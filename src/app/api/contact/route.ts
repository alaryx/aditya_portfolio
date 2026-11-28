import { db } from "@/lib/db";
import { sendContactNotification } from "@/lib/email";
import { apiError, assertSameOrigin, parseJson, route } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { contactInput, INQUIRY_LABELS } from "@/lib/validations";

const MIN_FILL_MS = 2500;
const MAX_LINKS = 5;

/**
 * Contact pipeline:
 * validate → spam checks → rate limit → store in PostgreSQL → attempt email
 * → record the real delivery status → tell the visitor exactly what happened.
 * A failed email never discards an already stored message.
 */
export const POST = route(async (request: Request) => {
  assertSameOrigin(request);
  const d = await parseJson(request, contactInput);

  // Spam signals are answered with a generic success so bots learn nothing; nothing is stored.
  const linkCount = (d.message.match(/https?:\/\//g) ?? []).length;
  const tooFast = d.elapsedMs !== undefined && d.elapsedMs < MIN_FILL_MS;
  if (d.company.trim() !== "" || tooFast || linkCount > MAX_LINKS) {
    return Response.json({ ok: true, data: { stored: true, emailStatus: "NOT_CONFIGURED" } }, { status: 202 });
  }

  const limited = await rateLimit("contact", clientIp(request.headers), 5, 60 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { ok: false, error: { code: "rate_limited", message: "You've sent several messages recently. Please try again later." } },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSeconds) } },
    );
  }

  const project = d.relatedProjectSlug
    ? await db.project.findFirst({
        where: { slug: d.relatedProjectSlug, status: { in: ["PUBLISHED", "ARCHIVED"] } },
        select: { id: true, title: true },
      })
    : null;
  if (d.relatedProjectSlug && !project) return apiError(422, "validation_failed", "The selected project doesn't exist.");

  const message = await db.contactMessage.create({
    data: {
      name: d.name,
      email: d.email,
      subject: d.subject,
      message: d.message,
      inquiryType: d.inquiryType,
      relatedProjectId: project?.id ?? null,
    },
  });

  const emailStatus = await sendContactNotification({
    name: d.name,
    email: d.email,
    subject: d.subject,
    message: d.message,
    inquiryLabel: INQUIRY_LABELS[d.inquiryType],
    projectTitle: project?.title,
  });
  await db.contactMessage.update({ where: { id: message.id }, data: { emailStatus } });
  await db.analyticsEvent.create({ data: { type: "CONTACT_SUBMIT", path: "/contact", projectId: project?.id ?? null } }).catch(() => {});

  return Response.json({ ok: true, data: { stored: true, emailStatus } }, { status: 201 });
});
