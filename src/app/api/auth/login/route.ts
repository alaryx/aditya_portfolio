import { DUMMY_HASH, verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { apiError, apiOk, assertSameOrigin, parseJson, route } from "@/lib/http";
import { checkRateLimit, clientIp, recordRateLimitEvent, resetRateLimit } from "@/lib/rate-limit";
import { loginInput } from "@/lib/validations";

const WINDOW_MS = 15 * 60 * 1000;

export const POST = route(async (request: Request) => {
  assertSameOrigin(request);
  const { email, password } = await parseJson(request, loginInput);
  const ip = clientIp(request.headers);

  // Two limits on FAILED attempts: per IP (spraying many accounts) and per account (guessing one password).
  const buckets = [
    ["login-ip", ip, 20],
    ["login-account", email, 5],
  ] as const;
  for (const [bucket, id, limit] of buckets) {
    const result = await checkRateLimit(bucket, id, limit, WINDOW_MS);
    if (!result.ok) {
      return Response.json(
        { ok: false, error: { code: "rate_limited", message: "Too many sign-in attempts. Try again later." } },
        { status: 429, headers: { "Retry-After": String(result.retryAfterSeconds) } },
      );
    }
  }

  const user = await db.user.findUnique({ where: { email } });
  // Always run a hash comparison so timing doesn't reveal whether the account exists.
  const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) {
    await Promise.all(buckets.map(([bucket, id]) => recordRateLimitEvent(bucket, id)));
    return apiError(401, "invalid_credentials", "Email or password is incorrect.");
  }
  if (user.role !== "ADMIN") return apiError(403, "forbidden", "This account does not have dashboard access.");

  await createSession(user.id);
  await resetRateLimit("login-account", email);
  return apiOk({ name: user.name });
});
