"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { ChevronUp } from "lucide-react";

import { useActiveSection, type SectionRef } from "@/hooks/useActiveSection";

type Ctx = {
  sections: SectionRef[];
  activeId: string;
  navigateTo: (id: string, opts?: { focus?: boolean }) => void;
};

const SectionNavContext = createContext<Ctx | null>(null);

export function useSectionNav() {
  const ctx = useContext(SectionNavContext);
  if (!ctx) throw new Error("useSectionNav must be used inside <SectionNavProvider>");
  return ctx;
}

/** One observer for the whole page, shared by the desktop rail and the compact control. */
export function SectionNavProvider({ sections, children }: { sections: SectionRef[]; children: ReactNode }) {
  const { activeId, navigateTo } = useActiveSection(sections);
  return (
    <SectionNavContext value={{ sections, activeId, navigateTo }}>
      {children}
      <SectionRail />
      <SectionIndicator />
    </SectionNavContext>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Progress through the active section (0–1), written straight to a CSS
 * variable on `target` — no React re-render per scroll frame.
 */
function useSectionProgress(activeId: string, target: RefObject<HTMLElement | null>) {
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = document.getElementById(activeId);
      const node = target.current;
      if (!el || !node) return;
      const r = el.getBoundingClientRect();
      const line = window.innerHeight * 0.35;
      const p = Math.min(1, Math.max(0, (line - r.top) / Math.max(1, r.height)));
      node.style.setProperty("--section-progress", p.toFixed(3));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [activeId, target]);
}

/* ------------------------------------------------------------------ */
/* Desktop: the navigation instrument                                   */
/* ------------------------------------------------------------------ */

/**
 * A vertical index scale on the left edge — tick marks, not a timeline.
 * The active tick lengthens and fills with the reader's progress through
 * that section; labels appear on hover/focus. Section changes are signalled
 * inside the rail's own footprint (tick draws in, counter rolls), so nothing
 * ever overlaps the content.
 */
function SectionRail() {
  const { sections, activeId, navigateTo } = useSectionNav();
  const listRef = useRef<HTMLOListElement>(null);
  const railRef = useRef<HTMLElement>(null);
  useSectionProgress(activeId, railRef);

  const activeIndex = Math.max(0, sections.findIndex((s) => s.id === activeId));

  // Roving keyboard movement between points.
  const onKeyDown = (e: KeyboardEvent<HTMLOListElement>) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    const links = Array.from(listRef.current?.querySelectorAll<HTMLAnchorElement>("a") ?? []);
    const i = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (i < 0) return;
    e.preventDefault();
    const next = e.key === "Home" ? 0 : e.key === "End" ? links.length - 1 : (i + (e.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
    links[next].focus();
  };

  return (
    <nav
      ref={railRef}
      aria-label="Page sections"
      className="section-rail fixed top-1/2 left-6 z-40 hidden -translate-y-1/2 min-[1360px]:block print:hidden"
    >
      <p className="mb-4 pl-px font-mono text-[10px] tracking-[0.14em] text-subtle tabular-nums" aria-hidden="true">
        <span key={activeId} className="rail-count text-foreground">
          {pad(activeIndex + 1)}
        </span>
        <span className="mx-1 text-border-hover">/</span>
        {pad(sections.length)}
      </p>
      <ol ref={listRef} onKeyDown={onKeyDown} className="flex flex-col">
        {sections.map((s, i) => {
          const active = s.id === activeId;
          const passed = i < activeIndex;
          return (
            <li key={s.id} className="relative">
              {/* Minor graduation between points — a scale, not a connector */}
              {i > 0 ? <span aria-hidden="true" className="rail-minor" /> : null}
              <a
                href={`#${s.id}`}
                aria-current={active ? "location" : undefined}
                aria-label={`${pad(i + 1)} ${s.label}`}
                onClick={(e) => {
                  e.preventDefault();
                  // Keyboard activation moves focus into the section; mouse clicks don't steal it.
                  navigateTo(s.id, { focus: e.detail === 0 });
                }}
                className="group relative flex h-7 items-center gap-2.5 rounded-sm outline-offset-4"
              >
                {/* Re-keyed on activation so the tick "draws in" — feedback that stays inside the rail. */}
                <span key={active ? `on-${activeId}` : "off"} aria-hidden="true" className={`rail-tick ${active ? "is-active" : passed ? "is-passed" : ""}`}>
                  {active ? <span className="rail-fill" /> : null}
                </span>
                <span
                  aria-hidden="true"
                  className={`font-mono text-[10px] tabular-nums transition-colors duration-200 ${active ? "text-foreground" : "text-subtle group-hover:text-muted"}`}
                >
                  {pad(i + 1)}
                </span>
                <span aria-hidden="true" className="rail-label">
                  {s.label}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
      {/* Screen readers hear section changes politely */}
      <p className="sr-only" aria-live="polite">
        {sections[activeIndex]?.label}
      </p>
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/* Smaller screens: compact section control                             */
/* ------------------------------------------------------------------ */

/** Bottom-corner readout that expands into a section list. Hidden over the hero. */
function SectionIndicator() {
  const { sections, activeId, navigateTo } = useSectionNav();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  useSectionProgress(activeId, ringRef);

  const activeIndex = Math.max(0, sections.findIndex((s) => s.id === activeId));
  const visible = activeIndex > 0;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !wrapRef.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={wrapRef}
      className={`fixed right-4 bottom-4 z-40 min-[1360px]:hidden print:hidden ${visible || open ? "section-chip-in" : "section-chip-out"}`}
      inert={!visible && !open}
    >
      {open ? (
        <ol id={listId} className="palette-in mb-2 w-56 overflow-hidden rounded-xl border border-border-hover bg-surface py-1.5 shadow-[0_24px_48px_-20px_rgba(0,0,0,0.8)]">
          {sections.map((s, i) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                aria-current={s.id === activeId ? "location" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  setOpen(false);
                  navigateTo(s.id, { focus: true });
                }}
                className={`flex items-center gap-3 px-3.5 py-2.5 text-sm transition-colors ${s.id === activeId ? "text-foreground" : "text-muted hover:text-foreground"}`}
              >
                <span className={`font-mono text-[10px] tabular-nums ${s.id === activeId ? "text-accent" : "text-subtle"}`}>{pad(i + 1)}</span>
                {s.label}
              </a>
            </li>
          ))}
        </ol>
      ) : null}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`Section ${activeIndex + 1} of ${sections.length}: ${sections[activeIndex]?.label}. Show all sections`}
        onClick={() => setOpen((o) => !o)}
        className="ml-auto flex h-10 items-center gap-2.5 rounded-full border border-border-hover bg-surface/95 pr-3.5 pl-2 text-sm text-foreground shadow-[0_12px_32px_-16px_rgba(0,0,0,0.9)] transition-colors hover:border-accent/50"
      >
        <div ref={ringRef} className="section-ring" aria-hidden="true">
          <span className="font-mono text-[9px] tabular-nums">{pad(activeIndex + 1)}</span>
        </div>
        <span className="max-w-[9rem] truncate">{sections[activeIndex]?.label}</span>
        <ChevronUp className={`size-3.5 text-subtle transition-transform duration-200 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
    </div>
  );
}
