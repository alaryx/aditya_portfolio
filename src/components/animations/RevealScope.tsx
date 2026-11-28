"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const KEYFRAMES: Keyframe[] = [
  { opacity: 0, transform: "translateY(18px)" },
  { opacity: 1, transform: "none" },
];

/**
 * One-time entrance for `[data-reveal]` elements.
 *
 * - Uses the Web Animations API, so it never writes attributes or inline
 *   styles into server-rendered markup (no hydration mismatches).
 * - Only arms elements that are below the viewport when the page settles;
 *   anything already visible is left alone (no flash on load).
 * - Each element animates once — scrolling back and forth never replays it.
 * - Skipped entirely for reduced motion, and without JavaScript nothing is hidden.
 * - Re-runs per route so client-side navigations get the same treatment.
 */
export default function RevealScope() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window) || !Element.prototype.animate) return;

    const armed = new Map<Element, Animation>();
    let observer: IntersectionObserver | null = null;

    // Wait a frame so the new route's layout (and any hash scroll) has settled.
    const frame = window.requestAnimationFrame(() => {
      const viewportBottom = window.innerHeight;
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const anim = armed.get(entry.target);
            observer?.unobserve(entry.target);
            if (!anim) continue;
            armed.delete(entry.target);
            anim.play();
            // Remove the effect once finished so the element's own styles apply again.
            anim.finished.then(() => anim.cancel()).catch(() => {});
          }
        },
        { rootMargin: "0px 0px -10% 0px", threshold: 0.1 },
      );

      document.querySelectorAll<HTMLElement>("main [data-reveal]").forEach((el) => {
        if (el.getBoundingClientRect().top < viewportBottom) return; // already on screen
        const delay = Number(getComputedStyle(el).getPropertyValue("--reveal-delay")) || 0;
        const anim = el.animate(KEYFRAMES, { duration: 620, delay, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" });
        anim.pause(); // holds the first keyframe (hidden) until it enters
        armed.set(el, anim);
        observer!.observe(el);
      });
    });

    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      // Never leave content hidden behind a cancelled navigation.
      armed.forEach((anim) => anim.cancel());
      armed.clear();
    };
  }, [pathname]);

  return null;
}
