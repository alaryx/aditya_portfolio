import { z } from "zod";

import { apiOk, authorizeAdmin, route } from "@/lib/http";
import { getAnalyticsSummary } from "@/lib/services/analytics";

export const GET = route(async (request: Request) => {
  await authorizeAdmin(request);
  const days = z.coerce.number().int().min(1).max(365).catch(30).parse(new URL(request.url).searchParams.get("days") ?? 30);
  return apiOk(await getAnalyticsSummary(days));
});
