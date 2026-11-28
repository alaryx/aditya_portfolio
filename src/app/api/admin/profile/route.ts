import { logActivity } from "@/lib/activity";
import { invalidate } from "@/lib/cache-tags";
import { db } from "@/lib/db";
import { apiError, apiOk, authorizeAdmin, parseJson, route } from "@/lib/http";
import { profileInput } from "@/lib/validations";

export const GET = route(async (request: Request) => {
  await authorizeAdmin(request);
  const profile = await db.profile.findUnique({ where: { id: "main" }, include: { profileImage: true, resumeAsset: true } });
  return profile ? apiOk(profile) : apiError(404, "not_found", "Profile has not been created. Run the seed.");
});

export const PUT = route(async (request: Request) => {
  const user = await authorizeAdmin(request);
  const data = await parseJson(request, profileInput);

  for (const [field, kind] of [
    ["profileImageId", "IMAGE"],
    ["resumeAssetId", "RAW"],
  ] as const) {
    const assetId = data[field];
    if (assetId) {
      const asset = await db.mediaAsset.findUnique({ where: { id: assetId }, select: { resourceType: true } });
      if (!asset || asset.resourceType !== kind) {
        return apiError(422, "invalid_asset", field === "resumeAssetId" ? "The resume must be an uploaded PDF." : "The profile image must be an uploaded image.");
      }
    }
  }

  const profile = await db.profile.upsert({ where: { id: "main" }, create: { id: "main", ...data }, update: data });
  invalidate("profile");
  await logActivity(user.id, "update", "profile", "Updated profile");
  return apiOk(profile);
});
