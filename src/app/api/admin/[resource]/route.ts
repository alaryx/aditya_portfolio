import { logActivity } from "@/lib/activity";
import { invalidate } from "@/lib/cache-tags";
import { apiOk, authorizeAdmin, parseJson, route } from "@/lib/http";
import { getResource } from "@/lib/services/admin-resources";

type Ctx = RouteContext<"/api/admin/[resource]">;

/** GET /api/admin/:resource — list records (admin only). */
export const GET = route(async (request: Request, ctx: Ctx) => {
  await authorizeAdmin(request);
  const { resource } = await ctx.params;
  return apiOk(await getResource(resource).list());
});

/** POST /api/admin/:resource — create a record. */
export const POST = route(async (request: Request, ctx: Ctx) => {
  const user = await authorizeAdmin(request);
  const { resource } = await ctx.params;
  const def = getResource(resource);
  const data = await parseJson(request, def.schema);
  const result = await def.create(data as never);
  invalidate(def.tag);
  await logActivity(user.id, "create", resource, result.summary, result.id);
  return apiOk({ id: result.id }, 201);
});
