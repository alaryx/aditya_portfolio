import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowUpRight, CheckCircle2, FileText, Mail } from "lucide-react";

import AdminPage from "@/components/admin/AdminPage";
import { ViewsChart } from "@/components/admin/AnalyticsCharts";
import { requireAdmin } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { getDashboardData, integrationStatus } from "@/lib/services/admin-data";
import { getAnalyticsSummary } from "@/lib/services/analytics";
import { INQUIRY_LABELS } from "@/lib/validations";

/** Private, per-request dashboard page: navigations may block on the session check. */
export const instant = false;

export const metadata: Metadata = { title: "Overview" };

function Stat({ label, value, href, note }: { label: string; value: number; href: string; note?: string }) {
  return (
    <Link href={href} className="group rounded-xl border border-border bg-surface/50 p-5 transition-colors hover:border-border-hover">
      <p className="font-mono text-[10px] tracking-[0.14em] text-subtle uppercase">{label}</p>
      <p className="mt-2 text-3xl font-semibold tracking-tight">{value}</p>
      {note ? <p className="mt-1 text-xs text-muted">{note}</p> : null}
    </Link>
  );
}

export default async function AdminOverview() {
  const user = await requireAdmin();
  const [d, analytics] = await Promise.all([getDashboardData(), getAnalyticsSummary(30)]);
  const integrations = integrationStatus();

  const checks = [
    { ok: d.drafts === 0, label: d.drafts ? `${d.drafts} draft project(s) not yet public` : "No pending drafts", href: "/admin/projects" },
    { ok: d.projectsWithoutMedia.length === 0, label: d.projectsWithoutMedia.length ? `${d.projectsWithoutMedia.length} published project(s) without media (using mockups)` : "All published projects have media", href: "/admin/projects" },
    { ok: d.projectsWithoutLinks.length === 0, label: d.projectsWithoutLinks.length ? `${d.projectsWithoutLinks.length} published project(s) without GitHub/live links` : "All projects have links", href: "/admin/projects" },
    { ok: Boolean(d.profile?.resumeAssetId), label: d.profile?.resumeAssetId ? "Resume PDF uploaded" : "No resume PDF — /resume offers print-to-PDF only", href: "/admin/profile" },
    { ok: integrations.cloudinary, label: integrations.cloudinary ? "Cloudinary configured" : "Cloudinary not configured — uploads disabled", href: "/admin/settings" },
    { ok: integrations.resend, label: integrations.resend ? "Resend configured" : "Resend not configured — messages are stored, no email alerts", href: "/admin/settings" },
  ];

  return (
    <AdminPage title={`Welcome back, ${user.name.split(" ")[0]}`} description="Content status at a glance. Every number below is read live from the database.">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Stat label="Published projects" value={d.published} href="/admin/projects" note={d.archived ? `+${d.archived} archived` : undefined} />
        <Stat label="Draft projects" value={d.drafts} href="/admin/projects" />
        <Stat label="Skills" value={d.skills} href="/admin/skills" />
        <Stat label="Experience" value={d.experiences} href="/admin/experience" />
        <Stat label="New messages" value={d.newMessages} href="/admin/messages" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section aria-labelledby="traffic-h" className="rounded-xl border border-border p-5">
          <div className="flex items-center justify-between">
            <h2 id="traffic-h" className="font-semibold">
              Page views · 30 days
            </h2>
            <Link href="/admin/analytics" className="inline-flex items-center gap-1 text-xs text-muted hover:text-foreground">
              Analytics <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          {analytics.hasData ? (
            <div className="mt-4">
              <ViewsChart data={analytics.daily} />
            </div>
          ) : (
            <p className="mt-10 mb-8 text-center text-sm text-muted">No visits recorded yet. Charts appear once real page views arrive.</p>
          )}
        </section>

        <section aria-labelledby="status-h" className="rounded-xl border border-border p-5">
          <h2 id="status-h" className="font-semibold">
            Portfolio status
          </h2>
          <ul className="mt-4 space-y-2.5">
            {checks.map((c) => (
              <li key={c.label}>
                <Link href={c.href} className="flex items-start gap-2.5 text-sm hover:text-foreground">
                  {c.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-300" aria-hidden="true" /> : <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-300" aria-hidden="true" />}
                  <span className={c.ok ? "text-muted" : "text-foreground"}>{c.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="msgs-h" className="rounded-xl border border-border p-5">
          <div className="flex items-center justify-between">
            <h2 id="msgs-h" className="font-semibold">
              Recent messages
            </h2>
            <Link href="/admin/messages" className="text-xs text-muted hover:text-foreground">
              Inbox
            </Link>
          </div>
          {d.recentMessages.length ? (
            <ul className="mt-3 divide-y divide-border">
              {d.recentMessages.map((m) => (
                <li key={m.id}>
                  <Link href={`/admin/messages?open=${m.id}`} className="flex items-start gap-3 py-3 hover:text-foreground">
                    <Mail className={`mt-0.5 size-4 shrink-0 ${m.status === "NEW" ? "text-accent" : "text-subtle"}`} aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-sm ${m.status === "NEW" ? "font-semibold text-foreground" : "text-muted"}`}>{m.subject}</span>
                      <span className="text-xs text-subtle">
                        {m.name} · {INQUIRY_LABELS[m.inquiryType]} · {formatDate(m.createdAt)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 text-sm text-muted">No messages yet.</p>
          )}
        </section>

        <section aria-labelledby="activity-h" className="rounded-xl border border-border p-5">
          <h2 id="activity-h" className="font-semibold">
            Recent content changes
          </h2>
          {d.activity.length ? (
            <ul className="mt-3 space-y-3">
              {d.activity.map((a) => (
                <li key={a.id} className="flex items-start gap-3 text-sm">
                  <FileText className="mt-0.5 size-4 shrink-0 text-subtle" aria-hidden="true" />
                  <span>
                    <span className="text-foreground">{a.summary}</span>
                    <span className="block text-xs text-subtle">
                      {a.user?.name ?? "System"} · {formatDate(a.createdAt)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 text-sm text-muted">No changes recorded yet. Edits made here will be listed.</p>
          )}
        </section>
      </div>
    </AdminPage>
  );
}
