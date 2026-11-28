import { destroySession } from "@/lib/auth/session";
import { apiOk, assertSameOrigin, route } from "@/lib/http";

export const POST = route(async (request: Request) => {
  assertSameOrigin(request);
  await destroySession();
  return apiOk({ signedOut: true });
});
