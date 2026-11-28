import { logActivity } from "@/lib/activity";
import { db } from "@/lib/db";
import { apiOk, authorizeAdmin, parseJson, route } from "@/lib/http";
import { messageUpdateInput } from "@/lib/validations";

type Ctx = RouteContext<"/api/admin/messages/[id]">;

export const PATCH = route(async (request: Request, ctx: Ctx) => {
  await authorizeAdmin(request);
  const { id } = await ctx.params;
  const { status } = await parseJson(request, messageUpdateInput);
  const message = await db.contactMessage.update({ where: { id }, data: { status } });
  return apiOk(message);
});

export const DELETE = route(async (request: Request, ctx: Ctx) => {
  const user = await authorizeAdmin(request);
  const { id } = await ctx.params;
  const m = await db.contactMessage.delete({ where: { id } });
  await logActivity(user.id, "delete", "messages", `Deleted message from ${m.name}`, id);
  return apiOk({ deleted: true });
});
