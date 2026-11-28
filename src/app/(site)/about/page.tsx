import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, GraduationCap } from "lucide-react";

import ContactCta from "@/components/site/ContactCta";
import PageHeader from "@/components/ui/PageHeader";
import SectionLink from "@/components/ui/SectionLink";
import { formatRange } from "@/lib/format";
import { getEducation, getExperiences, getProfile, getPublicProjects, getSkillCategories } from "@/lib/services/public";
import { revealDelay } from "@/lib/style";

export const metadata: Metadata = {
  title: "About",
  description: "Computer Science student at BIT Jaipur and Full-Stack Developer — background, engineering approach and technical focus.",
  alternates: { canonical: "/about" },
};

const approach = [
  { title: "Full-stack development", note: "From the schema and REST API to the screen a user touches — I like owning the whole path." },
  { title: "Frontend engineering", note: "Interfaces with clear hierarchy, responsive layout and motion that explains rather than decorates." },
  { title: "Product thinking", note: "Building for the person using it: roles, flows and the edge cases between them." },
  { title: "Problem-solving", note: "Grounded in data structures, algorithms and engineering fundamentals." },
  { title: "Continuous learning", note: "Currently exploring AI/ML and cybersecurity alongside web development." },
];

export default async function AboutPage() {
  const [profile, education, categories, projects, experiences] = await Promise.all([
    getProfile(),
    getEducation(),
    getSkillCategories(),
    getPublicProjects(),
    getExperiences(),
  ]);
  const degree = education[0];
  const paragraphs = (profile?.biography ?? "").split(/\n{2,}/).filter(Boolean);
  const focusCategories = categories.filter((c) => c.skills.some((s) => s.projects.length + s.experiences.length > 0)).slice(0, 6);

  const facts: [string, string][] = [
    ["name", profile?.name ?? ""],
    ["role", "Full-Stack Developer"],
    ...(degree ? ([["studying", `${degree.qualification}${degree.fieldOfStudy ? `, ${degree.fieldOfStudy}` : ""}`], ["at", degree.institution], ["years", formatRange(degree.startDate, degree.endDate, { precision: "year" })]] as [string, string][]) : []),
    ...(profile?.location ? ([["based", profile.location]] as [string, string][]) : []),
  ];

  return (
    <>
      <PageHeader index="01" label="About" title="More than just writing code." intro={profile?.headline} />

      <section className="pb-24">
        <div className="site-container grid gap-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-20">
          <div>
            <div className="prose-portfolio max-w-2xl text-base leading-8 text-muted sm:text-lg sm:leading-9" data-reveal>
              {paragraphs.map((p, i) => (
                <p key={i} className={i === 0 ? "text-foreground" : undefined}>
                  {p}
                </p>
              ))}
            </div>

            <h2 className="mt-20 font-mono text-xs tracking-[0.18em] text-subtle uppercase" data-reveal>
              <span className="text-accent">→</span> Engineering approach
            </h2>
            <ol className="mt-6 border-t border-border">
              {approach.map((p, i) => (
                <li
                  key={p.title}
                  data-reveal
                  style={revealDelay(i * 60)}
                  className="group grid grid-cols-[2.5rem_1fr] items-baseline gap-x-4 border-b border-border py-5 transition-colors duration-300 hover:border-border-hover sm:grid-cols-[3rem_minmax(0,14rem)_1fr]"
                >
                  <span className="font-mono text-xs text-subtle transition-colors group-hover:text-accent">0{i + 1}</span>
                  <span className="font-semibold text-foreground">{p.title}</span>
                  <span className="col-start-2 mt-1.5 text-sm leading-6 text-muted sm:col-start-3 sm:mt-0">{p.note}</span>
                </li>
              ))}
            </ol>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-[calc(var(--nav-height)+32px)] lg:self-start" aria-label="Profile summary">
            <div className="overflow-hidden rounded-xl border border-border bg-surface" data-reveal>
              <div className="flex items-center justify-between border-b border-border px-5 py-3">
                <span className="font-mono text-xs text-muted">profile.json</span>
                <span className="font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">from database</span>
              </div>
              <dl className="px-5 py-5 font-mono text-[13px] leading-7">
                <span className="text-[var(--syn-punct)]">{"{"}</span>
                {facts.map(([k, v], i) => (
                  <div key={k} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2 pl-4">
                    <dt className="text-[var(--syn-ident)]">&quot;{k}&quot;:</dt>
                    <dd className="break-words text-[var(--syn-string)]">
                      &quot;{v}&quot;{i < facts.length - 1 ? <span className="text-[var(--syn-punct)]">,</span> : null}
                    </dd>
                  </div>
                ))}
                <span className="text-[var(--syn-punct)]">{"}"}</span>
              </dl>
            </div>

            {degree ? (
              <Link href="/education" className="group flex items-start gap-4 rounded-xl border border-border p-5 transition-colors hover:border-border-hover" data-reveal>
                <GraduationCap className="mt-0.5 size-5 text-accent" aria-hidden="true" />
                <span className="flex-1">
                  <span className="block font-semibold text-foreground">{degree.institution}</span>
                  <span className="mt-1 block text-sm text-muted">
                    {degree.qualification} {degree.fieldOfStudy ? `in ${degree.fieldOfStudy}` : ""} · {formatRange(degree.startDate, degree.endDate, { precision: "year" })}
                  </span>
                </span>
                <ArrowUpRight className="size-4 text-subtle transition-colors group-hover:text-foreground" aria-hidden="true" />
              </Link>
            ) : null}

            <div className="rounded-xl border border-border p-5" data-reveal>
              <p className="font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">Technical focus</p>
              <ul className="mt-3 space-y-2.5">
                {focusCategories.map((c) => (
                  <li key={c.id} className="text-sm leading-6">
                    <span className="text-foreground">{c.name}</span>
                    <span className="text-muted">
                      {" — "}
                      {c.skills
                        .filter((s) => s.projects.length + s.experiences.length > 0)
                        .map((s) => s.name)
                        .join(", ")}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap gap-6 px-1 pt-2" data-reveal>
              <SectionLink href="/projects">{`View ${projects.length} projects`}</SectionLink>
              {experiences.length ? <SectionLink href="/experience">View experience</SectionLink> : null}
            </div>
          </aside>
        </div>
      </section>

      <ContactCta />
    </>
  );
}
