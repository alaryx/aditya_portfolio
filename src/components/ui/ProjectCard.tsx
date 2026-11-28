import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import ProjectPreview from "@/components/projects/ProjectPreview";
import Tag from "@/components/ui/Tag";
import type { ProjectCardData } from "@/lib/services/public";

type Layout = "feature" | "feature-reverse" | "compact";

type ProjectCardProps = {
  project: ProjectCardData;
  index?: number;
  layout?: Layout;
  maxTags?: number;
};

/**
 * One project, three compositions. The whole card links to the case study;
 * the title is the accessible link name.
 */
export default function ProjectCard({ project, index, layout = "compact", maxTags = 6 }: ProjectCardProps) {
  const tone = project.accentColor ?? "#4F7DFF";
  const skills = project.skills.map((s) => s.skill);
  const href = `/projects/${project.slug}`;
  const compact = layout === "compact";

  const text = (
    <div className="flex flex-col">
      <p className="flex flex-wrap items-center gap-2.5 font-mono text-[11px] tracking-[0.1em] text-subtle uppercase">
        <span className="size-1.5 rounded-full" style={{ backgroundColor: tone }} aria-hidden="true" />
        {index !== undefined ? <span className="text-foreground/80">{String(index).padStart(2, "0")}</span> : null}
        {index !== undefined ? <span aria-hidden="true">—</span> : null}
        {project.category}
        {project.status === "ARCHIVED" ? <span className="rounded border border-border px-1.5 py-0.5 text-[9px] tracking-normal normal-case">Archived</span> : null}
      </p>
      <h3 className={`mt-4 font-semibold tracking-[-0.03em] text-foreground ${compact ? "text-2xl" : "text-3xl sm:text-4xl"}`}>
        <Link href={href} className="after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none">
          {project.title}
        </Link>
      </h3>
      <p className="mt-3 text-base leading-7 text-muted">{project.shortDescription}</p>
      {project.role ? (
        <p className="mt-3 font-mono text-xs text-subtle">
          <span className="text-accent">role</span> {project.role}
        </p>
      ) : null}
      <ul className="mt-5 flex flex-wrap gap-2" aria-label={`${project.title} technologies`}>
        {skills.slice(0, maxTags).map((s) => (
          <li key={s.slug}>
            <Tag>{s.name}</Tag>
          </li>
        ))}
        {skills.length > maxTags ? (
          <li>
            <Tag>{`+${skills.length - maxTags}`}</Tag>
          </li>
        ) : null}
      </ul>
      <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
        View case study
        <ArrowUpRight
          className="size-4 text-accent transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          aria-hidden="true"
        />
      </span>
    </div>
  );

  const preview = (
    <div className="relative transition-transform duration-500 ease-out-soft group-hover:-translate-y-1">
      <ProjectPreview project={project} sizes={compact ? "(min-width: 1024px) 40vw, 100vw" : "(min-width: 1024px) 55vw, 100vw"} />
    </div>
  );

  const shell =
    "group relative rounded-2xl border border-border bg-surface/50 transition-colors duration-300 hover:border-border-hover focus-within:border-accent/60";

  if (compact) {
    return (
      <article className={`${shell} flex flex-col gap-7 p-5 sm:p-7`} data-reveal>
        {preview}
        {text}
      </article>
    );
  }

  return (
    <article
      className={`${shell} grid items-center gap-10 p-5 sm:p-8 lg:gap-14 lg:p-10 ${
        layout === "feature-reverse" ? "lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]" : "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]"
      }`}
      data-reveal
    >
      {layout === "feature-reverse" ? (
        <>
          <div className="order-2 lg:order-1">{preview}</div>
          <div className="order-1 lg:order-2">{text}</div>
        </>
      ) : (
        <>
          {text}
          {preview}
        </>
      )}
    </article>
  );
}
