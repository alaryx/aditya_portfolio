import { apiOk, route } from "@/lib/http";
import { getExperiences } from "@/lib/services/public";

/** GET /api/experience — published, read-only. */
export const GET = route(async () => apiOk(await getExperiences()));
