import { logActivity } from "@/lib/activity";
import { invalidate } from "@/lib/cache-tags";
import { destroyAsset, kindFromResourceType } from "@/lib/cloudinary";
import { db } from "@/lib/db";
import { apiError, apiOk, authorizeAdmin, parseJson, route } from "@/lib/http";
import { mediaUpdateInput } from "@/lib/validations";

type Ctx = RouteContext<"/api/admin/media/[id]">;

export const PATCH = route(async (request: Request, ctx: Ctx) => {
  await authorizeAdmin(request);
  const { id } = await ctx.params;
  const data = await parseJson(request, mediaUpdateInput);
  const asset = await db.mediaAsset.update({ where: { id }, data });
  invalidate("projects", "profile", "certifications", "achievements", "experience");
  return apiOk(asset);
});

/**
 * Safe deletion: refuse while any record still references the asset, then
 * remove it from Cloudinary first and only then from the database — so a
 * failed remote delete never leaves an orphaned file without a DB record.
 */
export const DELETE = route(async (request: Request, ctx: Ctx) => {
  const user = await authorizeAdmin(request);
  const { id } = await ctx.params;
  const asset = await db.mediaAsset.findUnique({
    where: { id },
    include: {
      _count: {
        select: { projectMedia: true, profileImageFor: true, resumeFor: true, certifications: true, achievements: true, experienceMedia: true },
      },
    },
  });
  if (!asset) return apiError(404, "not_found", "Asset not found.");

  const refs = Object.entries(asset._count).filter(([, n]) => n > 0);
  if (refs.length) {
    const where = refs.map(([k, n]) => `${n} ${k.replace(/([A-Z])/g, " $1").toLowerCase()}`).join(", ");
    return apiError(409, "in_use", `This asset is still in use (${where}). Remove it from that content first.`);
  }

  try {
    await destroyAsset(asset.cloudinaryPublicId, kindFromResourceType(asset.resourceType));
  } catch {
    return apiError(502, "cloudinary_failed", "Cloudinary could not delete the file. Nothing was changed — try again.");
  }
  await db.mediaAsset.delete({ where: { id } });
  await logActivity(user.id, "delete", "media", `Deleted ${asset.originalFilename ?? asset.cloudinaryPublicId}`, id);
  return apiOk({ deleted: true });
});

export const GET = route(async (request: Request, ctx: Ctx) => {
  await authorizeAdmin(request);
  const { id } = await ctx.params;
  const asset = await db.mediaAsset.findUnique({ where: { id } });
  return asset ? apiOk(asset) : apiError(404, "not_found", "Asset not found.");
});
