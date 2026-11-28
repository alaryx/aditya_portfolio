/**
 * Deterministic date formatting (UTC, fixed locale) so server and client
 * render identical strings — no hydration mismatches.
 */
const monthYear = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
const fullDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const formatMonthYear = (d: Date | string | null | undefined) => (d ? monthYear.format(new Date(d)) : "");
export const formatYear = (d: Date | string | null | undefined) => (d ? String(new Date(d).getUTCFullYear()) : "");
export const formatDate = (d: Date | string | null | undefined) => (d ? fullDate.format(new Date(d)) : "");

/** "May 2026 – Jul 2026", "2024 – 2028", "May 2026 – Present". */
export function formatRange(
  start: Date | string | null | undefined,
  end: Date | string | null | undefined,
  opts: { current?: boolean; precision?: "month" | "year" } = {},
) {
  const f = opts.precision === "year" ? formatYear : formatMonthYear;
  const s = f(start);
  const e = opts.current ? "Present" : f(end);
  if (s && e) return s === e ? s : `${s} – ${e}`;
  return s || e;
}

export const toISODate = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString().slice(0, 10) : "");

/** For <input type="month"> / "YYYY-MM" fields. */
export const toMonthValue = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString().slice(0, 7) : "");

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function siteUrl(path = "/") {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  return `${base}${path}`;
}
