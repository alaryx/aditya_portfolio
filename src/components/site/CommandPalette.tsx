"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowRight, CornerDownLeft, FileText, Folder, Search, Sparkles, Briefcase, Award, Compass } from "lucide-react";

import { OPEN_PALETTE_EVENT } from "@/components/layout/Navbar";
import { primaryNav, secondaryNav } from "@/config/navigation";

type Item = { type: string; title: string; subtitle: string; href: string };

const PAGES: Item[] = [...primaryNav, ...secondaryNav].map((l) => ({ type: "Page", title: l.label, subtitle: l.href, href: l.href }));

const ICONS: Record<string, typeof Search> = {
  Page: Compass,
  Project: Folder,
  Technology: Sparkles,
  Experience: Briefcase,
  Certification: Award,
};

/**
 * Global command palette (Ctrl/Cmd + K). Pages are filtered locally; projects,
 * technologies, experience and certifications come from /api/search.
 */
export default function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [remote, setRemote] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const listId = useId();

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setRemote([]);
    setActive(0);
    restoreRef.current?.focus?.();
  }, []);

  const show = useCallback(() => {
    restoreRef.current = document.activeElement as HTMLElement | null;
    setOpen(true);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) close();
        else show();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, show);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, show);
    };
  }, [open, close, show]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Debounced server search; stale responses are aborted.
  useEffect(() => {
    const q = query.trim();
    if (!open || q.length < 2) return;
    const controller = new AbortController();
    const t = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        const json = (await res.json()) as { ok: boolean; data?: Item[] };
        if (json.ok && json.data) setRemote(json.data);
      } catch {
        /* aborted or offline — keep local results */
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 180);
    return () => {
      controller.abort();
      window.clearTimeout(t);
    };
  }, [query, open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages = q ? PAGES.filter((p) => p.title.toLowerCase().includes(q)) : PAGES;
    return q.length >= 2 ? [...pages, ...remote] : pages;
  }, [query, remote]);

  const go = (item: Item | undefined) => {
    if (!item) return;
    close();
    router.push(item.href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(items[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Tab") {
      e.preventDefault(); // keep focus inside the dialog
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/65 px-4 pt-[12vh] backdrop-blur-sm print:hidden" onMouseDown={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search and navigate"
        className="palette-in w-full max-w-xl overflow-hidden rounded-xl border border-border-hover bg-surface shadow-[0_40px_80px_-20px_rgba(0,0,0,0.8)]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search className="size-4 shrink-0 text-subtle" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
              if (e.target.value.trim().length < 2) setRemote([]);
            }}
            onKeyDown={onKeyDown}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={items[active] ? `${listId}-${active}` : undefined}
            aria-autocomplete="list"
            placeholder="Search projects, technologies, pages…"
            className="h-14 w-full bg-transparent text-[15px] text-foreground placeholder:text-subtle focus:outline-none"
          />
          <kbd className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-subtle">Esc</kbd>
        </div>

        <ul id={listId} role="listbox" aria-label="Results" className="max-h-[50vh] overflow-y-auto p-2">
          {items.length === 0 ? (
            <li className="px-3 py-8 text-center text-sm text-muted">{loading ? "Searching…" : "No results."}</li>
          ) : (
            items.map((item, i) => {
              const Icon = ICONS[item.type] ?? FileText;
              const selected = i === active;
              return (
                <li
                  key={`${item.type}-${item.href}`}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(item)}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 ${selected ? "bg-accent-soft/70" : ""}`}
                >
                  <Icon className={`size-4 shrink-0 ${selected ? "text-accent" : "text-subtle"}`} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-foreground">{item.title}</span>
                    <span className="block truncate font-mono text-[11px] text-subtle">
                      {item.type} · {item.subtitle}
                    </span>
                  </span>
                  {selected ? <ArrowRight className="size-4 text-accent" aria-hidden="true" /> : null}
                </li>
              );
            })
          )}
        </ul>
        <div className="flex items-center gap-4 border-t border-border px-4 py-2.5 font-mono text-[10px] text-subtle">
          <span>↑↓ navigate</span>
          <span className="inline-flex items-center gap-1">
            <CornerDownLeft className="size-3" aria-hidden="true" /> open
          </span>
          <span className="ml-auto">{loading ? "searching…" : `${items.length} results`}</span>
        </div>
      </div>
    </div>
  );
}
