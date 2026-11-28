import { logActivity } from "@/lib/activity";
import { invalidate } from "@/lib/cache-tags";
import { db } from "@/lib/db";
import { apiError, apiOk, authorizeAdmin, parseJson, route } from "@/lib/http";
import { projectMediaInput } from "@/lib/validations";

/**
 * PUT /api/admin/project-media/:projectId — replaces a project's gallery in
 * one transaction (order = array order). Unlinking never deletes the asset
 * itself; that happens only from the media library once it is unused.
 */
export const PUT = route(async (request: Request, ctx: RouteContext<"/api/admin/project-media/[projectId]">) => {
  const user = await authorizeAdmin(request);
  const { projectId } = await ctx.params;
  const { items } = await parseJson(request, projectMediaInput);

  const project = await db.project.findUnique({ where: { id: projectId }, select: { title: true } });
  if (!project) return apiError(404, "not_found", "Project not found.");

  const assetIds = Array.from(new Set(items.map((i) => i.assetId)));
  if (assetIds.length !== items.length) return apiError(422, "duplicate_asset", "Each asset can appear once per project.");
  const found = await db.mediaAsset.count({ where: { id: { in: assetIds } } });
  if (found !== assetIds.length) return apiError(422, "unknown_asset", "One or more assets no longer exist.");

  // Only one featured item.
  let featuredSeen = false;
  const normalised = items.map((item, i) => {
    const isFeatured = item.isFeatured && !featuredSeen;
    if (isFeatured) featuredSeen = true;
    return { ...item, isFeatured, displayOrder: i + 1, projectId };
  });

  await db.$transaction([
    db.projectMedia.deleteMany({ where: { projectId } }),
    db.projectMedia.createMany({ data: normalised }),
  ]);
  invalidate("projects");
  await logActivity(user.id, "update", "projects", `Updated media for “${project.title}”`, projectId);
  return apiOk({ count: normalised.length });
});
