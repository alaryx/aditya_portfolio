import type { EmailDeliveryStatus } from "@/generated/prisma/client";

type ContactEmail = {
  name: string;
  email: string;
  subject: string;
  message: string;
  inquiryLabel: string;
  projectTitle?: string | null;
};

export const isEmailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.CONTACT_TO_EMAIL);

/**
 * Sends a notification for a stored contact message through Resend's HTTP API.
 * Returns the truthful delivery status — never pretends to have sent.
 */
export async function sendContactNotification(input: ContactEmail): Promise<EmailDeliveryStatus> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!apiKey || !to) return "NOT_CONFIGURED";

  const lines = [
    `Inquiry: ${input.inquiryLabel}`,
    input.projectTitle ? `Related project: ${input.projectTitle}` : null,
    "",
    input.message,
    "",
    `— ${input.name} <${input.email}>`,
  ].filter((l) => l !== null);

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL || "Portfolio <onboarding@resend.dev>",
        to: [to],
        reply_to: input.email,
        subject: `[Portfolio] ${input.subject}`,
        text: lines.join("\n"),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return "SENT";
    // Log Resend's reason server-side (e.g. unverified sender domain) — never shown to visitors.
    const body = (await res.json().catch(() => null)) as { message?: string; name?: string } | null;
    console.error(`[email] Resend rejected the notification (${res.status}): ${body?.name ?? ""} ${body?.message ?? ""}`.trim());
    return "FAILED";
  } catch (err) {
    console.error("[email] Resend request failed:", err instanceof Error ? err.message : err);
    return "FAILED";
  }
}
