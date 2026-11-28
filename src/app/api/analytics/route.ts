import { db } from "@/lib/db";
import { assertSameOrigin, parseJson, route } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { analyticsInput } from "@/lib/validations";

/**
 * Privacy-conscious event collection: no cookies, no IPs, no user agents.
 * Only the event type, path, optional project and the referrer's hostname.
 * The (hashed) IP is used solely for short-window rate limiting.
 */
export const POST = route(async (request: Request) => {
  assertSameOrigin(request);
  const d = await parseJson(request, analyticsInput);
  if (d.path.startsWith("/admin")) return new Response(null, { status: 204 });

  const limited = await rateLimit("analytics", clientIp(request.headers), 120, 10 * 60 * 1000);
  if (!limited.ok) return new Response(null, { status: 204 });

  let referrerHost: string | null = null;
  if (d.referrer) {
    try {
      const host = new URL(d.referrer).hostname;
      const self = request.headers.get("host")?.split(":")[0];
      referrerHost = host && host !== self ? host.slice(0, 120) : null;
    } catch {
      referrerHost = null;
    }
  }

  const project = d.projectSlug
    ? await db.project.findFirst({ where: { slug: d.projectSlug, status: { in: ["PUBLISHED", "ARCHIVED"] } }, select: { id: true } })
    : null;

  await db.analyticsEvent.create({
    data: { type: d.type, path: d.path.split("?")[0], label: d.label ?? null, projectId: project?.id ?? null, referrerHost },
  });
  return new Response(null, { status: 204 });
});
