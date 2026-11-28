import type { Metadata } from "next";

import AdminPage from "@/components/admin/AdminPage";
import { ViewsChart } from "@/components/admin/AnalyticsCharts";
import { requireAdmin } from "@/lib/auth/session";
import { getAnalyticsSummary } from "@/lib/services/analytics";

/** Private, per-request dashboard page: navigations may block on the session check. */
export const instant = false;

export const metadata: Metadata = { title: "Analytics" };

const LABELS = {
  PAGE_VIEW: "Page views",
  PROJECT_VIEW: "Project views",
  RESUME_DOWNLOAD: "Resume downloads",
  CONTACT_SUBMIT: "Contact submissions",
  CTA_CLICK: "CTA clicks",
} as const;

function Table({ title, rows, empty }: { title: string; rows: [string, number][]; empty: string }) {
  return (
    <section className="rounded-xl border border-border p-5" aria-label={title}>
      <h2 className="font-semibold">{title}</h2>
      {rows.length ? (
        <table className="mt-3 w-full text-sm">
          <tbody className="divide-y divide-border">
            {rows.map(([k, v]) => (
              <tr key={k}>
                <td className="truncate py-2 pr-4 text-muted">{k}</td>
                <td className="py-2 text-right font-mono">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="mt-3 text-sm text-subtle">{empty}</p>
      )}
    </section>
  );
}

/** Real, recorded events only. No IPs, cookies or user agents are collected. */
export default async function AnalyticsPage() {
  await requireAdmin();
  const a = await getAnalyticsSummary(30);
  return (
    <AdminPage
      title="Analytics"
      description="Last 30 days. Cookieless and privacy-conscious: Do Not Track and Global Privacy Control are honoured, and no IPs or user agents are stored."
    >
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {(Object.keys(LABELS) as (keyof typeof LABELS)[]).map((k) => (
          <div key={k} className="rounded-xl border border-border bg-surface/50 p-5">
            <p className="font-mono text-[10px] tracking-[0.14em] text-subtle uppercase">{LABELS[k]}</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight">{a.totals[k]}</p>
          </div>
        ))}
      </div>
      <section className="mt-6 rounded-xl border border-border p-5" aria-label="Page views per day">
        <h2 className="font-semibold">Page views per day</h2>
        {a.hasData ? (
          <div className="mt-4">
            <ViewsChart data={a.daily} />
          </div>
        ) : (
          <p className="my-10 text-center text-sm text-muted">No events recorded yet.</p>
        )}
      </section>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Table title="Top projects" rows={a.topProjects.map((p) => [p.title, p.views])} empty="No project views yet." />
        <Table title="Top pages" rows={a.topPages.map((p) => [p.path, p.views])} empty="No page views yet." />
        <Table title="Referrers" rows={a.topReferrers.map((r) => [r.host, r.visits])} empty="No external referrers yet." />
      </div>
    </AdminPage>
  );
}
