"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";

import ProjectPreview from "@/components/projects/ProjectPreview";
import Tag from "@/components/ui/Tag";
import type { getFeaturedProjects } from "@/lib/services/public";

type Project = Awaited<ReturnType<typeof getFeaturedProjects>>[number];

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Project index: a typographic list paired with a single sticky preview.
 * Pointing at (or focusing) a row brings its interface preview forward and
 * unfolds its details — the selection persists, so moving the cursor toward
 * the preview never makes it jump. Below `lg` every row is fully expanded
 * with its own preview: nothing depends on hover.
 */
export default function WorkIndex({ projects }: { projects: Project[] }) {
  const [active, setActive] = useState(0);

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16">
      <ol className="border-t border-border">
        {projects.map((p, i) => {
          const on = i === active;
          const tone = p.accentColor ?? "#4F7DFF";
          return (
            <li key={p.id} className="border-b border-border">
              <Link
                href={`/projects/${p.slug}`}
                onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
                onFocus={() => setActive(i)}
                aria-describedby={`work-${p.id}-summary`}
                className="work-row group block py-6 lg:py-7"
                data-active={on || undefined}
              >
                <div className="flex items-baseline justify-between gap-4">
                  <span className="flex items-baseline gap-4">
                    <span className="font-mono text-xs tabular-nums transition-colors duration-200" style={{ color: on ? tone : undefined }}>
                      {pad(i + 1)}
                    </span>
                    <span
                      className={`text-[clamp(1.6rem,3vw,2.35rem)] leading-tight font-semibold tracking-[-0.03em] transition-colors duration-200 ${
                        on ? "text-foreground" : "text-foreground lg:text-muted lg:group-hover:text-foreground"
                      }`}
                    >
                      {p.title}
                    </span>
                  </span>
                  <span className="hidden shrink-0 font-mono text-[11px] tracking-[0.1em] text-subtle uppercase sm:inline">{p.category}</span>
                </div>

                {/* Inline preview on smaller screens */}
                <div className="mt-6 lg:hidden">
                  <ProjectPreview project={p} sizes="100vw" />
                </div>

                {/* Details: always open below lg; unfold for the active row on desktop */}
                <div className={`grid transition-[grid-template-rows,opacity] duration-[var(--dur-slow)] ease-out-soft ${on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[1fr] lg:grid-rows-[0fr] lg:opacity-0"}`}>
                  <div className="min-h-0 overflow-hidden">
                    <p id={`work-${p.id}-summary`} className="mt-4 max-w-lg leading-7 text-muted lg:pl-9">
                      {p.shortDescription}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-2 lg:pl-9">
                      {p.skills.slice(0, 5).map((s) => (
                        <Tag key={s.skill.slug}>{s.skill.name}</Tag>
                      ))}
                      {p.skills.length > 5 ? <Tag>{`+${p.skills.length - 5}`}</Tag> : null}
                    </div>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground lg:ml-9">
                      Read case study
                      <ArrowUpRight
                        className="size-4 text-accent transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ol>

      {/* Desktop: one stage, previews cross-fade in place */}
      <div className="relative hidden lg:block" aria-hidden="true">
        <div className="sticky top-[calc(var(--nav-height)+40px)]">
          <div className="grid">
            {projects.map((p, i) => (
              <div
                key={p.id}
                className={`col-start-1 row-start-1 transition-[opacity,transform] duration-[var(--dur-slow)] ease-out-soft ${
                  i === active ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"
                }`}
              >
                <ProjectPreview project={p} sizes="(min-width: 1024px) 50vw, 100vw" />
              </div>
            ))}
          </div>
          <p className="mt-4 flex items-center justify-between gap-4 font-mono text-[11px] text-subtle">
            <span>{projects[active]?.role ?? projects[active]?.category}</span>
            <span className="ml-auto text-subtle/80">point at a project to preview</span>
            <span className="tabular-nums">
              {pad(active + 1)} / {pad(projects.length)}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
