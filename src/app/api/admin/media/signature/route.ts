import { z } from "zod";

import { createUploadSignature, UPLOAD_RULES } from "@/lib/cloudinary";
import { apiError, apiOk, authorizeAdmin, parseJson, route } from "@/lib/http";

const input = z.object({
  kind: z.enum(["image", "video", "raw"]),
  bytes: z.number().int().positive(),
  format: z.string().trim().toLowerCase().max(10),
});

/**
 * Step 2–4 of the upload flow: an authenticated admin asks for permission to
 * upload one file; the server checks type/size and returns a signature bound
 * to a server-chosen folder and allowed formats. The API secret never leaves.
 */
export const POST = route(async (request: Request) => {
  await authorizeAdmin(request);
  const { kind, bytes, format } = await parseJson(request, input);
  const rules = UPLOAD_RULES[kind];
  if (!rules.formats.includes(format)) {
    return apiError(422, "unsupported_type", `${rules.label} uploads must be one of: ${rules.formats.join(", ")}.`);
  }
  if (bytes > rules.maxBytes) {
    return apiError(422, "too_large", `${rules.label} uploads are limited to ${Math.round(rules.maxBytes / 1024 / 1024)} MB.`);
  }
  const signature = createUploadSignature(kind, Math.floor(Date.now() / 1000));
  if (!signature) {
    return apiError(503, "cloudinary_not_configured", "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.");
  }
  return apiOk(signature);
});
