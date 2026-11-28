"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";

import ProjectCard from "@/components/ui/ProjectCard";
import type { ProjectCardData } from "@/lib/services/public";

type Sort = "featured" | "newest" | "title";

const SORTS: { value: Sort; label: string }[] = [
  { value: "featured", label: "Featured first" },
  { value: "newest", label: "Most recent" },
  { value: "title", label: "A → Z" },
];

/**
 * Client-side discovery over the published set (small, already cached in the
 * page). Filters live in the URL so a filtered view can be shared.
 */
export default function ProjectExplorer({ projects }: { projects: ProjectCardData[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [, startTransition] = useTransition();

  const [q, setQ] = useState(params.get("q") ?? "");
  const [category, setCategory] = useState(params.get("category") ?? "");
  const [tech, setTech] = useState(params.get("tech") ?? "");
  const [featuredOnly, setFeaturedOnly] = useState(params.get("featured") === "1");
  const [sort, setSort] = useState<Sort>((params.get("sort") as Sort) || "featured");

  const sync = (next: Record<string, string>) => {
    const sp = new URLSearchParams();
    const merged = { q, category, tech, featured: featuredOnly ? "1" : "", sort: sort === "featured" ? "" : sort, ...next };
    for (const [k, v] of Object.entries(merged)) if (v) sp.set(k, v);
    const qs = sp.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };

  const categories = useMemo(() => Array.from(new Set(projects.map((p) => p.category))).sort(), [projects]);
  const technologies = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of projects) for (const s of p.skills) map.set(s.skill.slug, s.skill.name);
    return Array.from(map, ([slug, name]) => ({ slug, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [projects]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = projects.filter((p) => {
      if (category && p.category !== category) return false;
      if (tech && !p.skills.some((s) => s.skill.slug === tech)) return false;
      if (featuredOnly && !p.featured) return false;
      if (needle) {
        const hay = [p.title, p.shortDescription, p.category, ...p.skills.map((s) => s.skill.name)].join(" ").toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
    const sorted = [...list];
    if (sort === "title") sorted.sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === "newest")
      sorted.sort((a, b) => new Date(b.endDate ?? b.createdAt).getTime() - new Date(a.endDate ?? a.createdAt).getTime());
    else sorted.sort((a, b) => Number(b.featured) - Number(a.featured) || a.displayOrder - b.displayOrder);
    return sorted;
  }, [projects, q, category, tech, featuredOnly, sort]);

  const active = filtered.filter((p) => p.status !== "ARCHIVED");
  const archived = filtered.filter((p) => p.status === "ARCHIVED");
  const filtering = Boolean(q || category || tech || featuredOnly);
  const spotlight = !filtering && sort === "featured" ? active.find((p) => p.featured) : undefined;
  const grid = spotlight ? active.filter((p) => p.id !== spotlight.id) : active;

  const reset = () => {
    setQ("");
    setCategory("");
    setTech("");
    setFeaturedOnly(false);
    setSort("featured");
    startTransition(() => router.replace(pathname, { scroll: false }));
  };

  const chip = (on: boolean) =>
    `rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
      on ? "border-accent bg-accent text-white" : "border-border text-muted hover:border-border-hover hover:text-foreground"
    }`;

  return (
    <div>
      {/* Controls */}
      <div className="rounded-2xl border border-border bg-surface/50 p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_14rem_12rem]">
          <label className="relative block">
            <span className="sr-only">Search projects</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle" aria-hidden="true" />
            <input
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                sync({ q: e.target.value });
              }}
              placeholder="Search by name, description or technology"
              className="h-11 w-full rounded-lg border border-border bg-background pr-3 pl-10 text-sm text-foreground placeholder:text-subtle focus:border-accent focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="sr-only">Technology</span>
            <select
              value={tech}
              onChange={(e) => {
                setTech(e.target.value);
                sync({ tech: e.target.value });
              }}
              className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-accent focus:outline-none"
            >
              <option value="">All technologies</option>
              {technologies.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="sr-only">Sort</span>
            <select
              value={sort}
              onChange={(e) => {
                const v = e.target.value as Sort;
                setSort(v);
                sync({ sort: v === "featured" ? "" : v });
              }}
              className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-accent focus:outline-none"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
          <SlidersHorizontal className="mr-1 size-4 text-subtle" aria-hidden="true" />
          <button type="button" aria-pressed={!category} onClick={() => (setCategory(""), sync({ category: "" }))} className={chip(!category)}>
            All
          </button>
          {categories.map((c) => (
            <button key={c} type="button" aria-pressed={category === c} onClick={() => (setCategory(c), sync({ category: c }))} className={chip(category === c)}>
              {c}
            </button>
          ))}
          <span aria-hidden="true" className="mx-1 h-5 w-px bg-border" />
          <button
            type="button"
            aria-pressed={featuredOnly}
            onClick={() => (setFeaturedOnly(!featuredOnly), sync({ featured: featuredOnly ? "" : "1" }))}
            className={chip(featuredOnly)}
          >
            Featured
          </button>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between gap-4">
        <p className="font-mono text-xs text-subtle" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? "project" : "projects"}
        </p>
        {filtering ? (
          <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 rounded-md font-mono text-xs text-muted hover:text-foreground">
            <X className="size-3.5" aria-hidden="true" /> Clear filters
          </button>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-border px-6 py-16 text-center">
          <p className="text-lg font-semibold">No projects match those filters.</p>
          <button type="button" onClick={reset} className="mt-4 text-sm font-semibold text-accent hover:underline">
            Reset filters
          </button>
        </div>
      ) : null}

      {spotlight ? (
        <div className="mt-6">
          <ProjectCard project={spotlight} layout="feature" />
        </div>
      ) : null}

      {grid.length ? (
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:gap-8">
          {grid.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      ) : null}

      {archived.length ? (
        <section aria-labelledby="archive-title" className="mt-20">
          <h2 id="archive-title" className="font-mono text-xs tracking-[0.18em] text-subtle uppercase">
            Archive
          </h2>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {archived.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
