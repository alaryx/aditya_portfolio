"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

type EventType = "PAGE_VIEW" | "PROJECT_VIEW" | "RESUME_DOWNLOAD" | "CTA_CLICK";

function trackingAllowed() {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.doNotTrack !== "1" && nav.globalPrivacyControl !== true;
}

export function track(type: EventType, extra: { path?: string; projectSlug?: string; label?: string } = {}) {
  if (typeof window === "undefined" || !trackingAllowed()) return;
  const body = JSON.stringify({
    type,
    path: extra.path ?? window.location.pathname,
    projectSlug: extra.projectSlug,
    label: extra.label,
    referrer: document.referrer || undefined,
  });
  fetch("/api/analytics", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
}

/**
 * Cookieless, privacy-conscious analytics. Honours Do Not Track and Global
 * Privacy Control. Elements with `data-track="CTA_CLICK|RESUME_DOWNLOAD"` are
 * tracked through one delegated listener.
 */
export default function AnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    track("PAGE_VIEW", { path: pathname });
    const match = pathname.match(/^\/projects\/([a-z0-9-]+)$/);
    if (match) track("PROJECT_VIEW", { path: pathname, projectSlug: match[1] });
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-track]");
      if (!el) return;
      const type = el.dataset.track as EventType;
      if (type === "CTA_CLICK" || type === "RESUME_DOWNLOAD") track(type, { label: el.dataset.trackLabel });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
