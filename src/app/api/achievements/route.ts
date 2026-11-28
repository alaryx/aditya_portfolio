import { apiOk, route } from "@/lib/http";
import { getAchievements } from "@/lib/services/public";

/** GET /api/achievements — published, read-only. */
export const GET = route(async () => apiOk(await getAchievements()));
