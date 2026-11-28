import { logActivity } from "@/lib/activity";
import { invalidate } from "@/lib/cache-tags";
import { apiError, apiOk, authorizeAdmin, parseJson, route } from "@/lib/http";
import { getResource } from "@/lib/services/admin-resources";

type Ctx = RouteContext<"/api/admin/[resource]/[id]">;

export const GET = route(async (request: Request, ctx: Ctx) => {
  await authorizeAdmin(request);
  const { resource, id } = await ctx.params;
  const record = await getResource(resource).get(id);
  return record ? apiOk(record) : apiError(404, "not_found", "Record not found.");
});

/** PATCH replaces the editable fields (the editor always sends the full form). */
export const PATCH = route(async (request: Request, ctx: Ctx) => {
  const user = await authorizeAdmin(request);
  const { resource, id } = await ctx.params;
  const def = getResource(resource);
  const data = await parseJson(request, def.schema);
  const result = await def.update(id, data as never);
  invalidate(def.tag);
  await logActivity(user.id, "update", resource, result.summary, id);
  return apiOk({ id: result.id });
});

export const DELETE = route(async (request: Request, ctx: Ctx) => {
  const user = await authorizeAdmin(request);
  const { resource, id } = await ctx.params;
  const def = getResource(resource);
  const result = await def.remove(id);
  invalidate(def.tag);
  await logActivity(user.id, "delete", resource, result.summary, id);
  return apiOk({ deleted: true });
});
