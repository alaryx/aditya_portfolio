import Link from "next/link";

import Tag from "@/components/ui/Tag";
import type { ExperienceData } from "@/lib/services/public";

type Highlight = { title: string; detail: string };
type UserRole = { name: string; scope: string };

export const EMPLOYMENT_LABEL: Record<string, string> = {
  INTERNSHIP: "Internship",
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  FREELANCE: "Freelance",
};

/** Lifecycle strip — the ownership story, stage by stage. */
export function Lifecycle({ steps }: { steps: string[] }) {
  if (!steps.length) return null;
  return (
    <div>
      <p className="font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">Lifecycle owned</p>
      <ol className="mt-3 flex flex-wrap items-center gap-y-2">
        {steps.map((step, i) => (
          <li key={step} className="flex items-center">
            <span className="rounded-md border border-border bg-background px-2.5 py-1.5 font-mono text-[11px] text-foreground">{step}</span>
            {i < steps.length - 1 ? <span aria-hidden="true" className="mx-1.5 h-px w-4 bg-border-hover sm:w-6" /> : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function Highlights({ experience }: { experience: ExperienceData }) {
  const items = (experience.highlights as Highlight[] | null) ?? [];
  if (!items.length) return null;
  return (
    <div className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
      {items.map((h) => (
        <div key={h.title} className="bg-surface p-5">
          <p className="font-semibold text-foreground">{h.title}</p>
          <p className="mt-1.5 text-sm leading-6 text-muted">{h.detail}</p>
        </div>
      ))}
    </div>
  );
}

export function UserRoles({ experience }: { experience: ExperienceData }) {
  const roles = (experience.userRoles as UserRole[] | null) ?? [];
  if (!roles.length) return null;
  return (
    <div>
      <p className="font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">Roles served by the product</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {roles.map((r) => (
          <div key={r.name} className="rounded-lg border border-border p-4">
            <p className="font-mono text-xs text-accent">{r.name.toLowerCase()}/</p>
            <p className="mt-2 text-sm leading-6 text-muted">{r.scope}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SkillTags({ experience, linked = true }: { experience: ExperienceData; linked?: boolean }) {
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Technologies used">
      {experience.skills.map(({ skill }) => (
        <li key={skill.slug}>
          {linked ? (
            <Link href={`/skills/${skill.slug}`} className="inline-flex rounded-md transition-colors hover:text-foreground">
              <Tag className="hover:border-accent/50 hover:text-foreground">{skill.name}</Tag>
            </Link>
          ) : (
            <Tag>{skill.name}</Tag>
          )}
        </li>
      ))}
    </ul>
  );
}
