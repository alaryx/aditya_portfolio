"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Fraction of the viewport height (from the top) where the "activation line"
 * sits. The active section is the one that contains this line — a single,
 * consistent rule, so the highlighted section is always the one being read.
 * 0.35 keeps the line below the fixed navbar and near the reader's eye-line.
 */
export const ACTIVATION_LINE = 0.35;

export type SectionRef = { id: string; label: string };

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Determines the section under the activation line from live geometry.
 * Deterministic: the same scroll position always gives the same answer, so
 * there is no observer-ordering flicker when two sections meet.
 */
function resolveActive(ids: string[]): string | null {
  const els = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
  if (!els.length) return null;

  const doc = document.documentElement;
  // Bottom edge: short final sections may never reach the line — the last one wins at the end of the page.
  if (window.scrollY + window.innerHeight >= doc.scrollHeight - 2) return els[els.length - 1].id;

  const line = window.innerHeight * ACTIVATION_LINE;
  let active = els[0].id; // top edge: before any section reaches the line, the first is active
  for (const el of els) {
    if (el.getBoundingClientRect().top <= line) active = el.id;
    else break; // sections are in document order
  }
  return active;
}

/**
 * Tracks which page section is active and navigates between sections.
 *
 * - IntersectionObserver with a 1px "activation zone" re-resolves only when a
 *   section boundary crosses the line (no per-frame scroll math).
 * - A sentinel at the end of the page handles the bottom edge.
 * - During programmatic navigation the target is locked in, so intermediate
 *   sections don't flash while the page scrolls past them.
 * - The URL hash follows the active section with replaceState (no history spam);
 *   explicit navigation does the same, so the App Router history stays untouched.
 */
export function useActiveSection(sections: SectionRef[]) {
  const ids = sections.map((s) => s.id);
  const key = ids.join("|");
  const [activeId, setActiveId] = useState<string>(ids[0] ?? "");
  const lock = useRef<{ id: string; timer: number; dispose: () => void } | null>(null);
  const activeRef = useRef(activeId);

  const commit = useCallback((id: string | null) => {
    if (!id || id === activeRef.current) return;
    activeRef.current = id;
    setActiveId(id);
    // Keep the shareable URL in step without adding history entries.
    const hash = id === key.split("|")[0] ? "" : `#${id}`;
    if (window.location.hash !== hash) {
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.search}${hash}`);
    }
  }, [key]);

  const sync = useCallback(() => {
    if (lock.current) return;
    commit(resolveActive(key.split("|")));
  }, [commit, key]);

  useEffect(() => {
    const els = key.split("|").map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
    if (!els.length) return;

    const zone = new IntersectionObserver(sync, {
      // A 1px band at the activation line: fires exactly when a boundary crosses it.
      rootMargin: `-${ACTIVATION_LINE * 100}% 0px -${(1 - ACTIVATION_LINE) * 100}% 0px`,
      threshold: 0,
    });
    els.forEach((el) => zone.observe(el));

    // End-of-page sentinel.
    const sentinel = document.createElement("div");
    sentinel.setAttribute("aria-hidden", "true");
    sentinel.style.cssText = "height:1px;width:1px;pointer-events:none;";
    els[els.length - 1].after(sentinel);
    const end = new IntersectionObserver(sync, { threshold: 0 });
    end.observe(sentinel);

    window.addEventListener("resize", sync, { passive: true });
    sync();

    return () => {
      lock.current?.dispose();
      zone.disconnect();
      end.disconnect();
      sentinel.remove();
      window.removeEventListener("resize", sync);
    };
  }, [key, sync]);

  /** Smoothly scroll to a section, lock it as active until the scroll settles, then re-verify. */
  const navigateTo = useCallback(
    (id: string, opts: { focus?: boolean } = {}) => {
      const el = document.getElementById(id);
      if (!el) return;
      const reduced = prefersReducedMotion();

      // A newer navigation replaces any in-flight one (and its listeners).
      lock.current?.dispose();

      const onScroll = () => {
        // Fallback for browsers without `scrollend`: release once scrolling has been quiet.
        if (!lock.current) return;
        window.clearTimeout(lock.current.timer);
        lock.current.timer = window.setTimeout(release, 160);
      };
      const dispose = () => {
        window.removeEventListener("scrollend", release);
        window.removeEventListener("scroll", onScroll);
        if (lock.current) window.clearTimeout(lock.current.timer);
        lock.current = null;
      };
      function release() {
        dispose();
        sync();
      }
      lock.current = { id, timer: window.setTimeout(release, reduced ? 50 : 1200), dispose };
      window.addEventListener("scrollend", release, { once: true });
      window.addEventListener("scroll", onScroll, { passive: true });

      activeRef.current = id;
      setActiveId(id);
      const hash = id === key.split("|")[0] ? "" : `#${id}`;
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.search}${hash}`);
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });

      if (opts.focus) {
        // Move keyboard focus to the section so the next Tab continues from there.
        if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
        el.focus({ preventScroll: true });
      }
    },
    [key, sync],
  );

  return { activeId, navigateTo };
}
