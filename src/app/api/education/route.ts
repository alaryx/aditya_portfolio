import { apiOk, route } from "@/lib/http";
import { getEducation } from "@/lib/services/public";

/** GET /api/education — published, read-only. */
export const GET = route(async () => apiOk(await getEducation()));
