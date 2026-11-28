import { apiError, apiOk, route } from "@/lib/http";
import { getProjectBySlug } from "@/lib/services/public";

export const GET = route(async (_request: Request, ctx: RouteContext<"/api/projects/[slug]">) => {
  const { slug } = await ctx.params;
  const project = await getProjectBySlug(slug);
  return project ? apiOk(project) : apiError(404, "not_found", "Project not found.");
});
