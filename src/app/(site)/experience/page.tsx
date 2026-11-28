import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Building2, MapPin, Users } from "lucide-react";

import { EMPLOYMENT_LABEL, Highlights, Lifecycle, SkillTags } from "@/components/experience/ExperienceDetails";
import ContactCta from "@/components/site/ContactCta";
import PageHeader from "@/components/ui/PageHeader";
import { formatRange } from "@/lib/format";
import { getExperiences, getLeadership } from "@/lib/services/public";
import { revealDelay } from "@/lib/style";

export const metadata: Metadata = {
  title: "Experience",
  description: "Professional experience, responsibilities and technologies — plus leadership and community work.",
  alternates: { canonical: "/experience" },
};

export default async function ExperiencePage() {
  const [experiences, leadership] = await Promise.all([getExperiences(), getLeadership()]);

  return (
    <>
      <PageHeader
        index="02"
        label="Experience"
        title="Owning a product end to end."
        intro="Professional work first, then the community and leadership roles alongside it."
      />

      <section aria-label="Professional experience" className="pb-24">
        <div className="site-container">
          {experiences.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border px-6 py-12 text-center text-muted">No published experience yet.</p>
          ) : (
            <ol className="relative space-y-10 before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-px before:bg-border lg:before:left-[calc(15rem+27px)]">
              {experiences.map((e) => (
                <li key={e.id} className="relative grid gap-6 pl-10 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14 lg:pl-0" data-reveal>
                  <span aria-hidden="true" className="absolute top-2 left-0 size-[15px] rounded-full border-2 border-accent bg-background lg:left-[calc(15rem+20px)]" />
                  <div className="lg:pt-1 lg:text-right">
                    <p className="font-mono text-xs tracking-[0.12em] text-accent uppercase">{formatRange(e.startDate, e.endDate, { current: e.current })}</p>
                    <p className="mt-2 font-mono text-[11px] text-subtle">{EMPLOYMENT_LABEL[e.employmentType]}</p>
                    {e.location ? (
                      <p className="mt-3 flex items-start gap-2 text-sm leading-6 text-muted lg:justify-end">
                        <MapPin className="mt-1 size-3.5 shrink-0 text-subtle" aria-hidden="true" />
                        {e.location}
                      </p>
                    ) : null}
                  </div>

                  <article className="rounded-2xl border border-border bg-surface/60 p-6 sm:p-9 lg:ml-12">
                    <p className="flex items-center gap-2 font-mono text-[11px] tracking-[0.14em] text-subtle uppercase">
                      <Building2 className="size-3.5" aria-hidden="true" />
                      {e.company}
                    </p>
                    <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{e.role}</h2>
                    <p className="mt-5 max-w-2xl leading-7 text-muted">{e.summary}</p>
                    <div className="mt-8">
                      <Lifecycle steps={e.lifecycle} />
                    </div>
                    <div className="mt-8">
                      <Highlights experience={e} />
                    </div>
                    {e.projects.length ? (
                      <div className="mt-8">
                        <p className="font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">Related projects</p>
                        <ul className="mt-3 flex flex-wrap gap-2">
                          {e.projects.map(({ project }) => (
                            <li key={project.slug}>
                              <Link href={`/projects/${project.slug}`} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm text-foreground transition-colors hover:border-accent/50">
                                {project.title}
                                <ArrowUpRight className="size-3.5 text-accent" aria-hidden="true" />
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                    <div className="mt-8">
                      <SkillTags experience={e} />
                    </div>
                    <Link
                      href={`/experience/${e.slug}`}
                      className="group mt-8 inline-flex items-center gap-2 border-t border-border pt-5 text-sm font-semibold text-foreground"
                    >
                      Full role details
                      <ArrowUpRight className="size-4 text-accent transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                    </Link>
                  </article>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>

      {leadership.length ? (
        <section id="leadership" aria-labelledby="leadership-title" className="border-t border-border/60 py-20 sm:py-24">
          <div className="site-container grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14">
            <div data-reveal>
              <p className="flex items-center gap-2 font-mono text-[11px] tracking-[0.14em] text-subtle uppercase">
                <Users className="size-3.5" aria-hidden="true" /> Leadership &amp; community
              </p>
              <h2 id="leadership-title" className="mt-3 text-xl font-semibold tracking-tight">
                Beyond the codebase.
              </h2>
            </div>
            <ul className="grid gap-4 md:grid-cols-3">
              {leadership.map((l, i) => (
                <li key={l.id} data-reveal style={revealDelay(i * 70)} className="flex flex-col rounded-xl border border-border p-5">
                  <p className="font-mono text-[11px] text-accent">{formatRange(l.startDate, l.endDate, { precision: "year" })}</p>
                  <p className="mt-3 font-semibold text-foreground">{l.role}</p>
                  <p className="mt-1 text-sm text-muted">{l.organisation}</p>
                  <ul className="mt-4 space-y-2">
                    {(l.responsibilities.length ? l.responsibilities : [l.description]).map((r) => (
                      <li key={r} className="flex gap-2.5 text-sm leading-6 text-subtle">
                        <span aria-hidden="true" className="mt-[0.7em] h-px w-2.5 shrink-0 bg-border-hover" />
                        {r}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <ContactCta />
    </>
  );
}
