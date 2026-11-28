import { apiOk, route } from "@/lib/http";
import { searchContent } from "@/lib/services/search";

/** GET /api/search?q= — powers the command palette and global search. */
export const GET = route(async (request: Request) => {
  const q = new URL(request.url).searchParams.get("q") ?? "";
  return apiOk(await searchContent(q));
});
