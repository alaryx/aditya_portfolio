import type { Metadata } from "next";
import { GraduationCap, MapPin, School } from "lucide-react";

import ContactCta from "@/components/site/ContactCta";
import PageHeader from "@/components/ui/PageHeader";
import SectionLink from "@/components/ui/SectionLink";
import { formatRange, formatYear } from "@/lib/format";
import { getEducation } from "@/lib/services/public";
import { revealDelay } from "@/lib/style";

export const metadata: Metadata = {
  title: "Education",
  description: "B.Tech in Computer Science at Birla Institute of Technology, Jaipur (2024–2028), and schooling at Delhi Public School, Pune.",
  alternates: { canonical: "/education" },
};

export default async function EducationPage() {
  const education = await getEducation();
  return (
    <>
      <PageHeader label="Education" title="Engineering fundamentals, formally." intro="Computer Science at university, built on a CBSE schooling." />
      <section className="pb-24">
        <div className="site-container">
          <ol className="relative space-y-6 before:absolute before:top-3 before:bottom-3 before:left-[19px] before:w-px before:bg-border">
            {education.map((ed, i) => {
              const university = i === 0 || Boolean(ed.fieldOfStudy);
              const Icon = university ? GraduationCap : School;
              const years = ed.startDate ? formatRange(ed.startDate, ed.endDate, { precision: "year" }) : formatYear(ed.endDate);
              return (
                <li key={ed.id} className="relative grid grid-cols-[40px_1fr] gap-5" data-reveal style={revealDelay(i * 80)}>
                  <span className={`relative z-10 grid size-10 place-items-center rounded-full border ${university ? "border-accent bg-accent-soft text-accent" : "border-border bg-surface text-muted"}`}>
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <article className={`rounded-2xl border p-6 sm:p-8 ${university ? "border-accent/30 bg-accent-soft/20" : "border-border bg-surface/50"}`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
                          {ed.qualification}
                          {ed.fieldOfStudy ? <span className="text-muted"> in {ed.fieldOfStudy}</span> : null}
                        </h2>
                        <p className="mt-1.5 text-foreground/90">{ed.institution}</p>
                      </div>
                      <p className="font-mono text-xs text-accent">{years}</p>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
                      {ed.location ? (
                        <span className="flex items-center gap-1.5">
                          <MapPin className="size-3.5 text-subtle" aria-hidden="true" /> {ed.location}
                        </span>
                      ) : null}
                      {ed.board ? <span>{ed.board} Board</span> : null}
                      {ed.grade ? <span className="font-mono text-foreground">{ed.grade}</span> : null}
                    </div>
                    {ed.description ? <p className="mt-4 leading-7 text-muted">{ed.description}</p> : null}
                  </article>
                </li>
              );
            })}
          </ol>
          <div className="mt-12 flex flex-wrap gap-6">
            <SectionLink href="/certifications">Certifications</SectionLink>
            <SectionLink href="/resume">Resume</SectionLink>
          </div>
        </div>
      </section>
      <ContactCta />
    </>
  );
}
