export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: { code: string; message: string; fields?: Record<string, string[]> } };

/** Same-origin JSON fetch for admin APIs; never throws. */
export async function adminFetch<T = unknown>(url: string, init: { method?: string; body?: unknown } = {}): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      method: init.method ?? "GET",
      headers: init.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      credentials: "same-origin",
    });
    // An expired session on a dashboard API (not a failed login attempt) sends the admin back to sign in.
    if (res.status === 401 && url.startsWith("/api/admin")) {
      // Session expired: full navigation so server components re-check auth.
      window.location.assign(new URL(`/admin/login?next=${encodeURIComponent(window.location.pathname)}`, window.location.origin).href);
    }
    const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: T; error?: { code: string; message: string; fields?: Record<string, string[]> } } | null;
    if (res.ok && json?.ok) return { ok: true, data: json.data as T };
    return { ok: false, status: res.status, error: json?.error ?? { code: "http_" + res.status, message: `Request failed (${res.status}).` } };
  } catch {
    return { ok: false, status: 0, error: { code: "network", message: "Network error — check your connection." } };
  }
}

/** Flattens field errors like { "skillIds.0": [...] } to their top-level field. */
export function fieldErrors(fields?: Record<string, string[]>) {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(fields ?? {})) {
    const key = k.split(".")[0];
    if (!out[key]) out[key] = v[0];
  }
  return out;
}
