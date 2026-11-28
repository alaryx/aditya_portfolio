import { apiOk, route } from "@/lib/http";
import { getSkillCategories } from "@/lib/services/public";

/** GET /api/skills — published, read-only. */
export const GET = route(async () => apiOk(await getSkillCategories()));
