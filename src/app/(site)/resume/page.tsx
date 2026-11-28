import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Download, Mail } from "lucide-react";

import PrintButton from "@/components/site/PrintButton";
import { GitHubIcon, LinkedInIcon } from "@/components/ui/icons";
import { formatMonthYear, formatRange, formatYear } from "@/lib/format";
import {
  getAchievements,
  getCertifications,
  getEducation,
  getExperiences,
  getLeadership,
  getProfile,
  getPublicProjects,
  getSkillCategories,
} from "@/lib/services/public";

export const metadata: Metadata = {
  title: "Resume",
  description: "Interactive resume — experience, projects, skills, education and certifications, generated from the same records as the portfolio.",
  alternates: { canonical: "/resume" },
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="print-avoid-break border-t border-border py-8 first:border-t-0 first:pt-0">
      <h2 className="font-mono text-[11px] tracking-[0.18em] text-accent uppercase">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

const strip = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "");

/**
 * The online resume is rendered from the same PostgreSQL records as the rest
 * of the site, so an edit in the dashboard updates it automatically.
 */
export default async function ResumePage() {
  const [profile, experiences, projects, categories, education, certifications, achievements, leadership] = await Promise.all([
    getProfile(),
    getExperiences(),
    getPublicProjects(),
    getSkillCategories(),
    getEducation(),
    getCertifications(),
    getAchievements(),
    getLeadership(),
  ]);
  const resumeProjects = projects.filter((p) => p.status === "PUBLISHED").slice(0, 5);
  const skillGroups = categories.filter((c) => c.skills.length);

  return (
    <div className="page-top pb-24">
      <div className="site-container">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <p className="font-mono text-xs tracking-[0.18em] text-subtle uppercase">
            <span className="text-accent">→</span> Resume
          </p>
          <div className="flex flex-wrap gap-3">
            {profile?.resumeAsset ? (
              <a
                href={profile.resumeAsset.secureUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-track="RESUME_DOWNLOAD"
                data-track-label="pdf"
                className="group inline-flex h-12 items-center gap-2 rounded-lg bg-accent px-6 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
              >
                <Download className="size-4" aria-hidden="true" /> Download PDF
                <span className="font-mono text-[10px] text-white/70">updated {formatMonthYear(profile.resumeAsset.createdAt)}</span>
              </a>
            ) : null}
            <PrintButton primary={!profile?.resumeAsset} />
          </div>
        </div>

        <article className="print-plain mx-auto max-w-4xl rounded-2xl border border-border bg-surface/40 p-6 sm:p-12 print:border-0 print:p-0">
          <header className="border-b border-border pb-8">
            <h1 className="text-[clamp(2rem,5vw,3rem)] leading-tight font-semibold tracking-[-0.03em]">{profile?.name}</h1>
            <p className="mt-2 text-muted">{profile?.headline}</p>
            <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
              {profile?.email ? (
                <li>
                  <a href={`mailto:${profile.email}`} className="inline-flex items-center gap-1.5 text-foreground hover:text-accent">
                    <Mail className="size-3.5" aria-hidden="true" /> {profile.email}
                  </a>
                </li>
              ) : null}
              {profile?.githubUrl ? (
                <li>
                  <a href={profile.githubUrl} className="inline-flex items-center gap-1.5 text-foreground hover:text-accent">
                    <GitHubIcon className="size-3.5" /> {strip(profile.githubUrl)}
                  </a>
                </li>
              ) : null}
              {profile?.linkedinUrl ? (
                <li>
                  <a href={profile.linkedinUrl} className="inline-flex items-center gap-1.5 text-foreground hover:text-accent">
                    <LinkedInIcon className="size-3.5" /> {strip(profile.linkedinUrl)}
                  </a>
                </li>
              ) : null}
              {profile?.location ? <li className="text-muted">{profile.location}</li> : null}
            </ul>
          </header>

          <div className="pt-8">
            <Section title="Summary">
              <p className="leading-7 text-foreground/90">{profile?.professionalSummary}</p>
            </Section>

            <Section title="Technical skills">
              <dl className="grid gap-2.5">
                {skillGroups.map((c) => (
                  <div key={c.id} className="grid gap-1 sm:grid-cols-[13rem_1fr] sm:gap-4">
                    <dt className="text-sm font-semibold">{c.name}</dt>
                    <dd className="text-sm leading-6 text-muted">{c.skills.map((s) => s.name).join(", ")}</dd>
                  </div>
                ))}
              </dl>
            </Section>

            {experiences.length ? (
              <Section title="Experience">
                <div className="space-y-6">
                  {experiences.map((e) => (
                    <div key={e.id} className="print-avoid-break">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-semibold">
                          <Link href={`/experience/${e.slug}`} className="hover:text-accent">
                            {e.role}
                          </Link>{" "}
                          <span className="font-normal text-muted">— {e.company}</span>
                        </h3>
                        <span className="font-mono text-xs text-subtle">{formatRange(e.startDate, e.endDate, { current: e.current })}</span>
                      </div>
                      {e.location ? <p className="mt-0.5 text-sm text-subtle">{e.location}</p> : null}
                      <ul className="mt-3 space-y-1.5">
                        {[...e.responsibilities, ...e.achievements].map((r) => (
                          <li key={r} className="flex gap-2.5 text-sm leading-6 text-muted">
                            <span aria-hidden="true" className="mt-[0.7em] h-px w-2.5 shrink-0 bg-accent" />
                            {r}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </Section>
            ) : null}

            <Section title="Projects">
              <div className="space-y-5">
                {resumeProjects.map((p) => (
                  <div key={p.id} className="print-avoid-break">
                    <h3 className="font-semibold">
                      <Link href={`/projects/${p.slug}`} className="hover:text-accent">
                        {p.title}
                      </Link>{" "}
                      <span className="font-normal text-muted">— {p.category}</span>
                    </h3>
                    <p className="mt-1 text-sm leading-6 text-muted">{p.shortDescription}</p>
                    <p className="mt-1 font-mono text-[11px] text-subtle">{p.skills.map((s) => s.skill.name).join(" · ")}</p>
                  </div>
                ))}
              </div>
            </Section>

            <Section title="Education">
              <div className="space-y-3">
                {education.map((ed) => (
                  <div key={ed.id} className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm">
                      <span className="font-semibold">{ed.institution}</span>
                      <span className="text-muted">
                        {" "}
                        — {ed.qualification}
                        {ed.fieldOfStudy ? ` in ${ed.fieldOfStudy}` : ""}
                        {ed.board ? `, ${ed.board}` : ""}
                        {ed.grade ? ` — ${ed.grade}` : ""}
                      </span>
                    </p>
                    <span className="font-mono text-xs text-subtle">
                      {ed.startDate ? formatRange(ed.startDate, ed.endDate, { precision: "year" }) : formatYear(ed.endDate)}
                    </span>
                  </div>
                ))}
              </div>
            </Section>

            {certifications.length ? (
              <Section title="Certifications">
                <ul className="space-y-2">
                  {certifications.map((c) => (
                    <li key={c.id} className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                      <span>
                        <span className="font-semibold">{c.title}</span> <span className="text-muted">— {c.issuer}</span>
                      </span>
                      <span className="font-mono text-xs text-subtle">{formatMonthYear(c.issueDate)}</span>
                    </li>
                  ))}
                </ul>
              </Section>
            ) : null}

            {achievements.length ? (
              <Section title="Achievements">
                <ul className="space-y-2">
                  {achievements.map((a) => (
                    <li key={a.id} className="text-sm leading-6">
                      <span className="font-semibold">
                        {a.outcome ? `${a.outcome}, ` : ""}
                        {a.organisation}
                      </span>{" "}
                      <span className="text-muted">— {a.description}</span>
                    </li>
                  ))}
                </ul>
              </Section>
            ) : null}

            {leadership.length ? (
              <Section title="Leadership & activities">
                <ul className="space-y-2">
                  {leadership.map((l) => (
                    <li key={l.id} className="text-sm leading-6">
                      <span className="font-semibold">{l.role}</span>, <span>{l.organisation}</span>{" "}
                      <span className="font-mono text-xs text-subtle">({formatRange(l.startDate, l.endDate, { precision: "year" })})</span>
                      <span className="text-muted"> — {l.description}</span>
                    </li>
                  ))}
                </ul>
              </Section>
            ) : null}
          </div>
        </article>
      </div>
    </div>
  );
}
