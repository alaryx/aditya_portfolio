import { z } from "zod";

import { logActivity } from "@/lib/activity";
import { invalidate } from "@/lib/cache-tags";
import { HttpError, apiOk, authorizeAdmin, parseJson, route } from "@/lib/http";
import { getResource } from "@/lib/services/admin-resources";

const reorderInput = z.object({ ids: z.array(z.string().min(1)).min(1).max(500) });

/** POST /api/admin/:resource/reorder — sets displayOrder from the given id order (one transaction). */
export const POST = route(async (request: Request, ctx: RouteContext<"/api/admin/[resource]/reorder">) => {
  const user = await authorizeAdmin(request);
  const { resource } = await ctx.params;
  const def = getResource(resource);
  if (!def.reorder) throw new HttpError(400, "not_reorderable", "This resource can't be reordered.");
  const { ids } = await parseJson(request, reorderInput);
  await def.reorder(ids);
  invalidate(def.tag);
  await logActivity(user.id, "reorder", resource, `Reordered ${def.label.toLowerCase()} entries`);
  return apiOk({ reordered: ids.length });
});
