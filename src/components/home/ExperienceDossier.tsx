"use client";

import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { ArrowUpRight, MapPin } from "lucide-react";

import type { ExperienceData } from "@/lib/services/public";
import { formatRange } from "@/lib/format";
import { revealDelay } from "@/lib/style";

type Highlight = { title: string; detail: string };
type UserRole = { name: string; scope: string };

const FACETS = ["Contributions", "Stack", "Ownership"] as const;
type Facet = (typeof FACETS)[number];

/**
 * A role "dossier": the identity of the role on the left, and facets on the
 * right that let a reader switch between what was built, what it was built
 * with, and what was owned. Tabs, not hover — everything is reachable by
 * click, tap or keyboard, and the first facet is open by default.
 */
export default function ExperienceDossier({ experience: e }: { experience: ExperienceData }) {
  const [facet, setFacet] = useState<Facet>("Contributions");
  const tabsRef = useRef<HTMLDivElement>(null);
  const uid = useId();
  const highlights = (e.highlights as Highlight[] | null) ?? [];
  const roles = (e.userRoles as UserRole[] | null) ?? [];

  const onKeyDown = (ev: KeyboardEvent) => {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(ev.key)) return;
    ev.preventDefault();
    const i = FACETS.indexOf(facet);
    const next = ev.key === "Home" ? 0 : ev.key === "End" ? FACETS.length - 1 : (i + (ev.key === "ArrowRight" ? 1 : -1) + FACETS.length) % FACETS.length;
    setFacet(FACETS[next]);
    tabsRef.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[next]?.focus();
  };

  return (
    <article className="grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-20">
      {/* Identity */}
      <div data-reveal>
        <p className="font-mono text-xs tracking-[0.12em] text-accent uppercase">{formatRange(e.startDate, e.endDate, { current: e.current })}</p>
        <h3 className="mt-5 text-[clamp(1.9rem,3.6vw,2.8rem)] leading-[1.05] font-semibold tracking-[-0.03em]">{e.role}</h3>
        <p className="mt-3 text-lg text-foreground/80">{e.company}</p>
        {e.location ? (
          <p className="mt-2 flex items-center gap-2 text-sm text-subtle">
            <MapPin className="size-3.5" aria-hidden="true" /> {e.location}
          </p>
        ) : null}
        <p className="mt-7 max-w-md leading-7 text-muted">{e.summary}</p>

        {e.lifecycle.length ? (
          <ol className="mt-8 flex flex-wrap items-center gap-y-2" aria-label="Lifecycle owned">
            {e.lifecycle.map((step, i) => (
              <li key={step} className="flex items-center">
                <span className="rounded-md border border-border px-2.5 py-1.5 font-mono text-[11px] text-foreground/90">{step}</span>
                {i < e.lifecycle.length - 1 ? <span aria-hidden="true" className="mx-1.5 h-px w-3 bg-border-hover" /> : null}
              </li>
            ))}
          </ol>
        ) : null}

        <Link href={`/experience/${e.slug}`} className="group mt-9 inline-flex items-center gap-1.5 text-sm font-semibold">
          Full role details
          <ArrowUpRight className="size-4 text-accent transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Facets */}
      <div data-reveal style={revealDelay(90)}>
        <div ref={tabsRef} role="tablist" aria-label="Role details" onKeyDown={onKeyDown} className="flex gap-1 border-b border-border">
          {FACETS.map((f) => {
            const selected = f === facet;
            return (
              <button
                key={f}
                id={`${uid}-tab-${f}`}
                role="tab"
                type="button"
                aria-selected={selected}
                aria-controls={`${uid}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setFacet(f)}
                className={`facet-tab ${selected ? "is-selected" : ""}`}
              >
                {f}
              </button>
            );
          })}
        </div>

        <div id={`${uid}-panel`} role="tabpanel" aria-labelledby={`${uid}-tab-${facet}`} className="min-h-[19rem] pt-7">
          <div key={facet} className="facet-panel">
            {facet === "Contributions" ? (
              <ol className="space-y-3.5">
                {e.responsibilities.map((r, i) => (
                  <li key={r} className="grid grid-cols-[2rem_1fr] gap-2 leading-7">
                    <span className="pt-0.5 font-mono text-[11px] text-subtle tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                    <span className="text-foreground/85">{r}</span>
                  </li>
                ))}
              </ol>
            ) : null}

            {facet === "Stack" ? (
              <div>
                <ul className="flex flex-wrap gap-2">
                  {e.skills.map(({ skill }) => (
                    <li key={skill.slug}>
                      <Link
                        href={`/skills/${skill.slug}`}
                        className="inline-flex rounded-lg border border-border px-3 py-2 text-sm transition-colors duration-200 hover:border-accent/50 hover:bg-accent-soft/40"
                      >
                        {skill.name}
                      </Link>
                    </li>
                  ))}
                </ul>
                {e.projects.length ? (
                  <p className="mt-6 text-sm text-muted">
                    Built:{" "}
                    {e.projects.map(({ project }, i) => (
                      <span key={project.slug}>
                        {i ? ", " : ""}
                        <Link href={`/projects/${project.slug}`} className="text-foreground underline decoration-border-hover underline-offset-4 hover:decoration-accent">
                          {project.title}
                        </Link>
                      </span>
                    ))}
                  </p>
                ) : null}
              </div>
            ) : null}

            {facet === "Ownership" ? (
              <div className="space-y-6">
                {highlights.length ? (
                  <dl className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
                    {highlights.map((h) => (
                      <div key={h.title} className="bg-background p-4">
                        <dt className="text-sm font-semibold">{h.title}</dt>
                        <dd className="mt-1 text-sm leading-6 text-muted">{h.detail}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
                {roles.length ? (
                  <ul className="grid gap-3 sm:grid-cols-3" aria-label="Roles served">
                    {roles.map((r) => (
                      <li key={r.name}>
                        <p className="font-mono text-xs text-accent">{r.name.toLowerCase()}/</p>
                        <p className="mt-1.5 text-sm leading-6 text-muted">{r.scope}</p>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {e.achievements.length ? (
                  <ul className="space-y-2">
                    {e.achievements.map((a) => (
                      <li key={a} className="border-l-2 border-accent/60 pl-4 text-sm leading-6 text-foreground/85">
                        {a}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}
