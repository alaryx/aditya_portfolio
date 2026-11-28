import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { logActivity } from "@/lib/activity";
import { destroyAsset, UPLOAD_RULES, verifyUploadResponse } from "@/lib/cloudinary";
import { db } from "@/lib/db";
import { apiError, apiOk, authorizeAdmin, paginationSchema, parseJson, route } from "@/lib/http";
import { mediaRegisterInput } from "@/lib/validations";

const listQuery = paginationSchema.extend({
  q: z.string().trim().max(100).optional(),
  type: z.enum(["IMAGE", "VIDEO", "RAW"]).optional(),
});

/** GET /api/admin/media — searchable, filterable, paginated library with usage. */
export const GET = route(async (request: Request) => {
  await authorizeAdmin(request);
  const params = listQuery.parse(Object.fromEntries(new URL(request.url).searchParams));
  const where: Prisma.MediaAssetWhereInput = {
    ...(params.type ? { resourceType: params.type } : {}),
    ...(params.q
      ? {
          OR: [
            { originalFilename: { contains: params.q, mode: "insensitive" } },
            { altText: { contains: params.q, mode: "insensitive" } },
            { cloudinaryPublicId: { contains: params.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const [total, items] = await db.$transaction([
    db.mediaAsset.count({ where }),
    db.mediaAsset.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
      include: {
        projectMedia: { select: { project: { select: { id: true, title: true } } } },
        _count: { select: { profileImageFor: true, resumeFor: true, certifications: true, achievements: true, experienceMedia: true } },
      },
    }),
  ]);
  return apiOk({ items, total, page: params.page, pageSize: params.pageSize });
});

/**
 * Step 7 of the upload flow: the browser forwards Cloudinary's response.
 * We verify Cloudinary's own signature before trusting any of it, re-check
 * the size limit, and only then store the metadata.
 */
export const POST = route(async (request: Request) => {
  const user = await authorizeAdmin(request);
  const d = await parseJson(request, mediaRegisterInput);

  if (!verifyUploadResponse(d.publicId, d.version, d.signature)) {
    return apiError(400, "invalid_signature", "Upload response could not be verified.");
  }
  const rules = UPLOAD_RULES[d.resourceType];
  if (d.bytes > rules.maxBytes) {
    await destroyAsset(d.publicId, d.resourceType).catch(() => {});
    return apiError(422, "too_large", `${rules.label} exceeds the size limit and was removed.`);
  }

  const asset = await db.mediaAsset.upsert({
    where: { cloudinaryPublicId: d.publicId },
    create: {
      cloudinaryPublicId: d.publicId,
      secureUrl: d.secureUrl,
      resourceType: d.resourceType === "image" ? "IMAGE" : d.resourceType === "video" ? "VIDEO" : "RAW",
      format: d.format ?? null,
      width: d.width ?? null,
      height: d.height ?? null,
      bytes: d.bytes,
      originalFilename: d.originalFilename ?? null,
      altText: d.altText,
    },
    update: {},
  });
  await logActivity(user.id, "upload", "media", `Uploaded ${asset.originalFilename ?? asset.cloudinaryPublicId}`, asset.id);
  return apiOk(asset, 201);
});
