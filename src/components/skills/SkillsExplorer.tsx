"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";

import type { getSkillCategories } from "@/lib/services/public";

type Categories = Awaited<ReturnType<typeof getSkillCategories>>;
type SkillEntry = Categories[number]["skills"][number];

/** Keys identifying the projects and roles a skill is used in. */
const usageKeys = (s: SkillEntry) => [...s.projects.map((p) => `p:${p.project.slug}`), ...s.experiences.map((e) => `e:${e.experience.slug}`)];

/**
 * Interactive skill ecosystem. Selecting a technology shows where it's used;
 * technologies sharing a project or role light up as "used alongside".
 */
export default function SkillsExplorer({ categories }: { categories: Categories }) {
  const all = useMemo(() => categories.flatMap((c) => c.skills.map((s) => ({ ...s, category: c.name }))), [categories]);
  const initial = all.find((s) => s.slug === "react") ?? all[0];
  const [selected, setSelected] = useState(initial?.slug);
  const [filter, setFilter] = useState<"all" | "used">("all");

  const current = all.find((s) => s.slug === selected) ?? initial;

  const related = useMemo(() => {
    if (!current) return new Set<string>();
    const keys = new Set(usageKeys(current));
    return new Set(all.filter((s) => s.slug !== current.slug && usageKeys(s).some((k) => keys.has(k))).map((s) => s.slug));
  }, [all, current]);

  if (!current) return <p className="text-muted">No skills have been added yet.</p>;

  const usedCount = (s: (typeof all)[number]) => s.projects.length + s.experiences.length + s.certifications.length;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-8">
      <div>
        <div className="mb-4 flex items-center gap-2" role="group" aria-label="Show">
          {(["all", "used"] as const).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors ${filter === f ? "border-accent bg-accent text-white" : "border-border text-muted hover:text-foreground"}`}
            >
              {f === "all" ? "Everything" : "Used in my work"}
            </button>
          ))}
        </div>
        <div className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2">
          {categories.map((cat) => {
            const skills = filter === "used" ? cat.skills.filter((s) => s.projects.length + s.experiences.length + s.certifications.length > 0) : cat.skills;
            if (!skills.length) return null;
            return (
              <div key={cat.id} className="group/cat bg-background p-5 transition-colors duration-300 hover:bg-surface/60 sm:p-6">
                <h2 className="font-mono text-[11px] tracking-[0.14em] text-foreground uppercase">{cat.name}</h2>
                {cat.description ? (
                  <p className="mt-1.5 text-sm leading-6 text-subtle transition-colors duration-300 group-hover/cat:text-muted">{cat.description}</p>
                ) : null}
                <ul className="mt-4 flex flex-wrap gap-2">
                  {skills.map((skill) => {
                    const isSelected = skill.slug === current.slug;
                    const isRelated = related.has(skill.slug);
                    return (
                      <li key={skill.slug}>
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setSelected(skill.slug)}
                          className={`rounded-md border px-2.5 py-1.5 text-[13px] font-medium transition-[background-color,border-color,color,transform] duration-200 active:scale-[0.96] ${
                            isSelected
                              ? "border-accent bg-accent text-white"
                              : isRelated
                                ? "border-accent/45 bg-accent-soft/50 text-foreground"
                                : "border-border text-muted hover:border-border-hover hover:text-foreground"
                          }`}
                        >
                          {skill.name}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      <aside aria-live="polite" className="lg:sticky lg:top-[calc(var(--nav-height)+32px)] lg:self-start">
        <div className="rounded-2xl border border-border bg-surface p-6">
          <p className="font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">{current.category}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight">{current.name}</p>
          {current.description ? <p className="mt-3 text-sm leading-6 text-muted">{current.description}</p> : null}

          <p className="mt-6 font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">Where it&apos;s used</p>
          {usedCount(current) ? (
            <ul className="mt-3 space-y-2">
              {current.experiences.map(({ experience: e }) => (
                <UsageLink key={`e-${e.slug}`} href={`/experience/${e.slug}`} kind="Experience" label={`${e.role} — ${e.company}`} />
              ))}
              {current.projects.map(({ project: p }) => (
                <UsageLink key={`p-${p.slug}`} href={`/projects/${p.slug}`} kind="Project" label={p.title} />
              ))}
              {current.certifications.map(({ certification: c }) => (
                <UsageLink key={`c-${c.slug}`} href={`/certifications#${c.slug}`} kind="Certification" label={c.title} />
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm leading-6 text-muted">Part of my toolkit — not tied to a featured project on this site.</p>
          )}

          {related.size ? (
            <>
              <p className="mt-6 font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">Used alongside</p>
              <p className="mt-2 text-sm leading-6 text-muted">
                {all
                  .filter((s) => related.has(s.slug))
                  .map((s) => s.name)
                  .join(" · ")}
              </p>
            </>
          ) : null}

          <Link href={`/skills/${current.slug}`} className="group mt-6 inline-flex items-center gap-2 text-sm font-semibold text-foreground">
            Open {current.name}
            <ArrowUpRight className="size-4 text-accent transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
          </Link>
        </div>
        <p className="mt-3 px-1 font-mono text-[11px] leading-5 text-subtle">Select any technology. Highlighted ones appear in the same projects or roles.</p>
      </aside>
    </div>
  );
}

function UsageLink({ href, kind, label }: { href: string; kind: string; label: string }) {
  return (
    <li>
      <Link href={href} className="group flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5 transition-colors hover:border-border-hover">
        <span>
          <span className="block font-mono text-[10px] text-accent">{kind}</span>
          <span className="text-sm text-foreground">{label}</span>
        </span>
        <ArrowUpRight className="size-4 shrink-0 text-subtle transition-colors group-hover:text-foreground" aria-hidden="true" />
      </Link>
    </li>
  );
}
