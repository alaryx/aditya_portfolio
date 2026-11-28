import { db } from "@/lib/db";

export type AnalyticsSummary = {
  days: number;
  totals: Record<"PAGE_VIEW" | "PROJECT_VIEW" | "RESUME_DOWNLOAD" | "CONTACT_SUBMIT" | "CTA_CLICK", number>;
  daily: { date: string; views: number }[];
  topProjects: { title: string; slug: string; views: number }[];
  topPages: { path: string; views: number }[];
  topReferrers: { host: string; visits: number }[];
  hasData: boolean;
};

/** Aggregates real recorded events only — nothing is estimated or invented. */
export async function getAnalyticsSummary(days = 30): Promise<AnalyticsSummary> {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [byType, daily, topProjects, topPages, topReferrers] = await Promise.all([
    db.analyticsEvent.groupBy({ by: ["type"], where: { createdAt: { gte: since } }, _count: { _all: true } }),
    db.$queryRaw<{ day: Date; views: bigint }[]>`
      SELECT date_trunc('day', "createdAt") AS day, COUNT(*)::bigint AS views
      FROM "AnalyticsEvent"
      WHERE "type" = 'PAGE_VIEW' AND "createdAt" >= ${since}
      GROUP BY 1 ORDER BY 1`,
    db.analyticsEvent.groupBy({
      by: ["projectId"],
      where: { type: "PROJECT_VIEW", createdAt: { gte: since }, projectId: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { projectId: "desc" } },
      take: 5,
    }),
    db.analyticsEvent.groupBy({
      by: ["path"],
      where: { type: "PAGE_VIEW", createdAt: { gte: since } },
      _count: { _all: true },
      orderBy: { _count: { path: "desc" } },
      take: 8,
    }),
    db.analyticsEvent.groupBy({
      by: ["referrerHost"],
      where: { createdAt: { gte: since }, referrerHost: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { referrerHost: "desc" } },
      take: 5,
    }),
  ]);

  const totals = { PAGE_VIEW: 0, PROJECT_VIEW: 0, RESUME_DOWNLOAD: 0, CONTACT_SUBMIT: 0, CTA_CLICK: 0 };
  for (const row of byType) totals[row.type] = row._count._all;

  // Fill every day so the chart has a continuous axis.
  const counts = new Map(daily.map((d) => [d.day.toISOString().slice(0, 10), Number(d.views)]));
  const series: AnalyticsSummary["daily"] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    series.push({ date, views: counts.get(date) ?? 0 });
  }

  const projects = await db.project.findMany({
    where: { id: { in: topProjects.map((p) => p.projectId!).filter(Boolean) } },
    select: { id: true, title: true, slug: true },
  });
  const byId = new Map(projects.map((p) => [p.id, p]));

  return {
    days,
    totals,
    daily: series,
    topProjects: topProjects
      .map((p) => ({ ...byId.get(p.projectId!)!, views: p._count._all }))
      .filter((p) => p.title),
    topPages: topPages.map((p) => ({ path: p.path, views: p._count._all })),
    topReferrers: topReferrers.map((r) => ({ host: r.referrerHost!, visits: r._count._all })),
    hasData: Object.values(totals).some((n) => n > 0),
  };
}
