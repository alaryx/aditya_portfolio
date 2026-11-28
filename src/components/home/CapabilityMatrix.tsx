"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, X } from "lucide-react";

import type { getSkillCategories } from "@/lib/services/public";

type Categories = Awaited<ReturnType<typeof getSkillCategories>>;
type Skill = Categories[number]["skills"][number];

const usageKeys = (s: Skill) => [...s.projects.map((p) => `p:${p.project.slug}`), ...s.experiences.map((e) => `e:${e.experience.slug}`)];
const usedInWork = (s: Skill) => s.projects.length + s.experiences.length + s.certifications.length > 0;

/**
 * Capability matrix: the technologies actually used in the work shown on
 * this site, grouped by layer. Pointing at a technology traces its
 * relationships (what it was used with); clicking or tapping pins it and
 * shows where it was used. Fully readable without any interaction.
 */
export default function CapabilityMatrix({ categories }: { categories: Categories }) {
  const [pinned, setPinned] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  const rows = useMemo(() => categories.map((c) => ({ ...c, skills: c.skills.filter(usedInWork) })).filter((c) => c.skills.length), [categories]);
  const all = useMemo(() => rows.flatMap((r) => r.skills), [rows]);
  const totalSkills = categories.reduce((n, c) => n + c.skills.length, 0);

  const focusSlug = hovered ?? pinned;
  const focus = all.find((s) => s.slug === focusSlug) ?? null;

  const related = useMemo(() => {
    if (!focus) return null;
    const keys = new Set(usageKeys(focus));
    return new Set(all.filter((s) => s.slug !== focus.slug && usageKeys(s).some((k) => keys.has(k))).map((s) => s.slug));
  }, [all, focus]);

  return (
    <div>
      <div className="border-t border-border" onPointerLeave={() => setHovered(null)}>
        {rows.map((row) => (
          <div key={row.id} className="grid gap-3 border-b border-border py-5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-8">
            <p className="pt-1.5 font-mono text-[11px] tracking-[0.12em] text-subtle uppercase">{row.name}</p>
            <ul className="flex flex-wrap gap-2">
              {row.skills.map((s) => {
                const isFocus = s.slug === focusSlug;
                const isPinned = s.slug === pinned;
                const isRelated = related?.has(s.slug);
                const dim = focus && !isFocus && !isRelated;
                return (
                  <li key={s.slug}>
                    <button
                      type="button"
                      aria-pressed={isPinned}
                      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(s.slug)}
                      onFocus={() => setHovered(s.slug)}
                      onBlur={() => setHovered(null)}
                      onClick={() => setPinned((p) => (p === s.slug ? null : s.slug))}
                      className={`capability ${isFocus ? "is-focus" : isRelated ? "is-related" : ""} ${dim ? "is-dim" : ""} ${isPinned ? "is-pinned" : ""}`}
                    >
                      {s.name}
                      <span className="capability-count" aria-label={`used in ${s.projects.length + s.experiences.length} projects and roles`}>
                        {s.projects.length + s.experiences.length || "·"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      {/* Readout */}
      <div className="mt-6 min-h-[5.5rem] rounded-xl border border-border bg-surface/40 p-5" aria-live="polite">
        {focus ? (
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-lg font-semibold">
                {focus.name}
                {related?.size ? <span className="ml-2 font-mono text-[11px] font-normal text-subtle">used alongside {related.size}</span> : null}
              </p>
              <p className="mt-1.5 text-sm leading-6 text-muted">
                {[...focus.experiences.map((e) => `${e.experience.role} — ${e.experience.company}`), ...focus.projects.map((p) => p.project.title), ...focus.certifications.map((c) => c.certification.title)].join(" · ")}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link href={`/skills/${focus.slug}`} className="group inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-semibold transition-colors hover:border-accent/50">
                Open {focus.name}
                <ArrowUpRight className="size-3.5 text-accent transition-transform group-hover:translate-x-px group-hover:-translate-y-px" aria-hidden="true" />
              </Link>
              {pinned ? (
                <button type="button" onClick={() => setPinned(null)} aria-label="Clear selection" className="grid size-9 place-items-center rounded-lg border border-border text-muted hover:text-foreground">
                  <X className="size-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <p className="text-sm leading-6 text-muted">
            <span className="text-foreground">{all.length} technologies</span> used across the projects and roles on this site. Point at one to trace what
            it was used with; select it to pin.
          </p>
        )}
      </div>

      <p className="mt-6 text-sm text-muted">
        {totalSkills - all.length > 0 ? `${totalSkills - all.length} more in the wider toolkit. ` : ""}
        <Link href="/skills" className="font-semibold text-foreground underline decoration-border-hover underline-offset-4 hover:decoration-accent">
          Explore every technology
        </Link>
      </p>
    </div>
  );
}
