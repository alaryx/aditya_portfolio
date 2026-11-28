import { apiOk, route } from "@/lib/http";
import { getCertifications } from "@/lib/services/public";

/** GET /api/certifications — published, read-only. */
export const GET = route(async () => apiOk(await getCertifications()));
