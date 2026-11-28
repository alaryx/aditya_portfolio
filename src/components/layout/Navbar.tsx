"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, Search, X } from "lucide-react";

import { isActive, secondaryNav, type NavLink } from "@/config/navigation";

export const OPEN_PALETTE_EVENT = "aks:open-palette";

/**
 * Global routes only. Movement *within* the homepage belongs to the section
 * rail, so the two never duplicate each other.
 */
const DOCK_LINKS: NavLink[] = [
  { label: "Work", href: "/projects" },
  { label: "Experience", href: "/experience" },
  { label: "Skills", href: "/skills" },
  { label: "About", href: "/about" },
  { label: "Resume", href: "/resume" },
];

const MENU_LINKS: NavLink[] = [{ label: "Home", href: "/" }, ...DOCK_LINKS, ...secondaryNav.filter((l) => !DOCK_LINKS.some((d) => d.href === l.href))];

/**
 * Contextual navigation dock.
 * Over the hero it is an open header carrying the identity line; once the
 * visitor moves into the content it condenses into a compact, centred dock.
 * Links reveal their destination route on hover — the navigation shows where
 * it goes, in the site's own engineering vocabulary.
 */
export default function Navbar() {
  const pathname = usePathname();
  const [docked, setDocked] = useState(false);
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Close the menu on route change (derived during render, no effect).
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  // On the homepage the dock forms as the hero gives way; elsewhere almost immediately.
  useEffect(() => {
    const threshold = () => (pathname === "/" ? window.innerHeight * 0.45 : 24);
    let frame = 0;
    const update = () => {
      frame = 0;
      setDocked(window.scrollY > threshold());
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
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLElement>("a")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => mq.matches && setOpen(false);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const openPalette = () => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));
  const state = open ? "open" : docked ? "docked" : "open-top";

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 print:hidden">
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={`pointer-events-auto fixed inset-0 -z-10 bg-black/60 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${open ? "opacity-100" : "pointer-events-none! opacity-0"}`}
      />

      <div className="dock pointer-events-auto" data-state={state}>
        <nav aria-label="Primary" className="flex h-full items-center justify-between gap-4 px-4 sm:px-5">
          {/* Identity */}
          <Link href="/" className="dock-brand group flex min-w-0 items-center rounded-md" aria-label="Aditya Kumar Singh — home">
            <span className="font-mono text-[17px] font-medium tracking-tight text-foreground">
              AKS<span className="text-accent transition-colors duration-200 group-hover:text-sky">.</span>
            </span>
            <span className="dock-identity hidden lg:flex" aria-hidden="true">
              <span className="mx-3.5 h-6 w-px bg-border" />
              <span className="flex flex-col font-mono text-[10px] leading-[1.35] tracking-[0.06em] whitespace-nowrap">
                <span className="text-muted">Aditya Kumar Singh</span>
                <span className="text-subtle">full-stack · frontend</span>
              </span>
            </span>
          </Link>

          {/* Routes */}
          <ul className="hidden items-center gap-0.5 lg:flex">
            {DOCK_LINKS.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link href={item.href} aria-current={active ? "page" : undefined} className={`dock-link group ${active ? "is-active" : ""}`}>
                    <span className="dock-roll" aria-hidden="true">
                      <span>{item.label}</span>
                      <span className="font-mono text-[11px] text-sky">{item.href}</span>
                    </span>
                    <span className="sr-only">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Actions */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={openPalette}
              aria-label="Search (Ctrl+K)"
              className="inline-flex h-9 items-center gap-2 rounded-lg px-2.5 text-sm text-muted transition-colors duration-200 hover:bg-elevated hover:text-foreground"
            >
              <Search className="size-4" aria-hidden="true" />
              <kbd className="dock-kbd hidden rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-subtle xl:inline">Ctrl K</kbd>
            </button>
            <Link
              href="/contact"
              aria-current={pathname === "/contact" ? "page" : undefined}
              data-track="CTA_CLICK"
              data-track-label="dock-contact"
              className="group hidden h-9 items-center gap-1.5 rounded-lg bg-accent px-3.5 text-[13px] font-semibold text-white transition-[background-color,transform] duration-200 hover:bg-accent-hover active:scale-[0.97] sm:inline-flex"
            >
              Contact
              <ArrowUpRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-px group-hover:-translate-y-px" aria-hidden="true" />
            </Link>
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              className="inline-flex size-9 items-center justify-center rounded-lg border border-border text-foreground transition-colors hover:border-border-hover lg:hidden"
            >
              {open ? <X className="size-4" aria-hidden="true" /> : <Menu className="size-4" aria-hidden="true" />}
            </button>
          </div>
        </nav>

        {/* Menu sheet (below lg) — part of the dock, not a separate overlay */}
        <div
          id="mobile-menu"
          ref={panelRef}
          inert={!open}
          className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-out-soft lg:hidden ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
        >
          <div className="min-h-0">
            <ul className="border-t border-border px-2 py-2">
              {MENU_LINKS.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center justify-between rounded-lg px-3 py-3 text-base font-medium transition-colors ${active ? "bg-elevated text-foreground" : "text-muted hover:bg-elevated/60 hover:text-foreground"}`}
                    >
                      {item.label}
                      <span className="font-mono text-[11px] text-subtle">{item.href}</span>
                    </Link>
                  </li>
                );
              })}
              <li className="px-1 pt-2 pb-1 sm:hidden">
                <Link href="/contact" className="flex h-11 items-center justify-center gap-1.5 rounded-lg bg-accent text-sm font-semibold text-white">
                  Contact <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </header>
  );
}
