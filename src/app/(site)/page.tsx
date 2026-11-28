import Link from "next/link";
import { ArrowUpRight, Mail } from "lucide-react";

import CapabilityMatrix from "@/components/home/CapabilityMatrix";
import ExperienceDossier from "@/components/home/ExperienceDossier";
import { SectionNavProvider } from "@/components/home/SectionNav";
import WorkIndex from "@/components/home/WorkIndex";
import CopyEmail from "@/components/sections/CopyEmail";
import Hero from "@/components/sections/Hero";
import { ButtonLink } from "@/components/ui/Button";
import { GitHubIcon, LinkedInIcon } from "@/components/ui/icons";
import SectionHeading from "@/components/ui/SectionHeading";
import { formatRange, formatYear, siteUrl } from "@/lib/format";
import { jsonLd } from "@/lib/json-ld";
import {
  getAchievements,
  getCertifications,
  getEducation,
  getExperiences,
  getFeaturedProjects,
  getLeadership,
  getProfile,
  getPublicProjectSlugs,
  getSkillCategories,
} from "@/lib/services/public";
import { revealDelay } from "@/lib/style";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Home — one continuous page: identity → work → experience → capabilities →
 * recognition → background → contact. Every item comes from PostgreSQL; the
 * section list is derived from the data, so empty sections never appear in
 * the navigation instrument.
 */
export default async function HomePage() {
  const [profile, projects, allProjects, experiences, categories, achievements, leadership, education, certifications] = await Promise.all([
    getProfile(),
    getFeaturedProjects(4),
    getPublicProjectSlugs(),
    getExperiences(),
    getSkillCategories(),
    getAchievements(),
    getLeadership(),
    getEducation(),
    getCertifications(),
  ]);

  const sections = [
    { id: "home", label: "Introduction", show: true },
    { id: "work", label: "Selected work", show: projects.length > 0 },
    { id: "experience", label: "Experience", show: experiences.length > 0 },
    { id: "capabilities", label: "Capabilities", show: true },
    { id: "recognition", label: "Recognition", show: achievements.length + leadership.length > 0 },
    { id: "about", label: "Background", show: true },
    { id: "contact", label: "Contact", show: true },
  ]
    .filter((s) => s.show)
    .map(({ id, label }) => ({ id, label }));
  const indexOf = (id: string) => pad(sections.findIndex((s) => s.id === id) + 1);

  const [primaryExperience, ...otherExperience] = experiences;
  const name = profile?.name ?? "Aditya Kumar Singh";
  const summarySentences = (profile?.professionalSummary ?? "").split(/(?<=\.)\s+/);

  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name,
    jobTitle: "Full-Stack Developer",
    description: profile?.professionalSummary,
    url: siteUrl("/"),
    alumniOf: education[0]?.institution,
    sameAs: [profile?.githubUrl, profile?.linkedinUrl].filter(Boolean),
  };

  return (
    <SectionNavProvider sections={sections}>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(person)} />

      <Hero name={name} />

      {/* ───────────── Selected work ───────────── */}
      {projects.length ? (
        <section id="work" aria-labelledby="work-title" className="section-padding relative">
          <div className="site-container">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <SectionHeading
                index={indexOf("work")}
                label="Selected work"
                id="work-title"
                title={
                  <>
                    Ideas, <span className="text-accent">shipped</span> as products.
                  </>
                }
                intro="Each project opens a full case study — problem, architecture, implementation and stack."
              />
              <Link href="/projects" className="group mb-1 inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition-colors hover:text-foreground" data-reveal>
                All {allProjects.length} projects
                <ArrowUpRight className="size-4 text-accent transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-14 lg:mt-20">
              <WorkIndex projects={projects} />
            </div>
          </div>
        </section>
      ) : null}

      {/* ───────────── Experience ───────────── */}
      {primaryExperience ? (
        <section id="experience" aria-labelledby="experience-title" className="section-padding relative border-t border-border/60">
          <div className="site-container">
            <SectionHeading index={indexOf("experience")} label="Experience" id="experience-title" title="Owning a product end to end." />
            <div className="mt-14 lg:mt-20">
              <ExperienceDossier experience={primaryExperience} />
            </div>
            {otherExperience.length ? (
              <ul className="mt-16 border-t border-border">
                {otherExperience.map((e) => (
                  <li key={e.id} className="border-b border-border">
                    <Link href={`/experience/${e.slug}`} className="group flex flex-wrap items-baseline justify-between gap-3 py-5">
                      <span className="font-semibold">
                        {e.role} <span className="font-normal text-muted">— {e.company}</span>
                      </span>
                      <span className="font-mono text-xs text-subtle">{formatRange(e.startDate, e.endDate, { current: e.current })}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* ───────────── Capabilities ───────────── */}
      <section id="capabilities" aria-labelledby="capabilities-title" className="section-padding relative border-y border-border/60 bg-surface/25">
        <div className="site-container grid gap-12 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-16">
          <div className="lg:sticky lg:top-[calc(var(--nav-height)+48px)] lg:self-start">
            <SectionHeading
              index={indexOf("capabilities")}
              label="Capabilities"
              id="capabilities-title"
              title="A connected toolkit, not a checklist."
              intro="Grouped by layer and counted by where each one was actually used. No percentages — just the work."
            />
          </div>
          <div data-reveal>
            <CapabilityMatrix categories={categories} />
          </div>
        </div>
      </section>

      {/* ───────────── Recognition & involvement ───────────── */}
      {achievements.length + leadership.length ? (
        <section id="recognition" aria-labelledby="recognition-title" className="section-padding relative">
          <div className="site-container">
            <SectionHeading index={indexOf("recognition")} label="Recognition" id="recognition-title" title="Recognition and involvement." />
            <div className="mt-14 grid gap-14 lg:mt-20 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)] lg:gap-20">
              <ol className="border-t border-border">
                {achievements.map((a, i) => (
                  <li key={a.id} className="border-b border-border" data-reveal style={revealDelay(i * 80)}>
                    <Link href={`/achievements/${a.slug}`} className="recognition-row group grid gap-4 py-8 sm:grid-cols-[11rem_minmax(0,1fr)_auto] sm:gap-8">
                      <span
                        className={`text-[clamp(1.9rem,3.6vw,2.6rem)] leading-none font-semibold tracking-[-0.04em] ${a.outcome === "Winner" ? "text-foreground" : "text-subtle"}`}
                      >
                        {a.outcome ?? a.category}
                        {a.outcome === "Winner" ? <span className="text-accent">.</span> : null}
                      </span>
                      <span>
                        <span className="block font-mono text-[11px] tracking-[0.12em] text-subtle uppercase">{a.organisation}</span>
                        <span className="mt-2 block text-xl font-semibold tracking-tight">{a.title}</span>
                        <span className="mt-2 block max-w-lg leading-7 text-muted">{a.description}</span>
                      </span>
                      <ArrowUpRight className="recognition-arrow hidden size-5 text-subtle group-hover:text-accent sm:block" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ol>

              <div data-reveal style={revealDelay(120)}>
                <h3 className="font-mono text-[11px] tracking-[0.14em] text-subtle uppercase">Involvement</h3>
                <ul className="mt-5 space-y-6">
                  {leadership.map((l) => (
                    <li key={l.id}>
                      <p className="font-semibold">{l.role}</p>
                      <p className="mt-0.5 text-sm text-muted">{l.organisation}</p>
                      <p className="mt-1 font-mono text-[11px] text-subtle">{formatRange(l.startDate, l.endDate, { precision: "year" })}</p>
                    </li>
                  ))}
                </ul>
                {certifications.length ? (
                  <Link href="/certifications" className="group mt-10 flex items-center justify-between gap-3 border-t border-border pt-5 text-sm">
                    <span>
                      <span className="font-semibold">{certifications.length} certifications</span>
                      <span className="block text-muted">{certifications[0].issuer}</span>
                    </span>
                    <ArrowUpRight className="size-4 text-accent transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* ───────────── Background (about & education) ───────────── */}
      <section id="about" aria-labelledby="about-title" className="section-padding relative border-t border-border/60">
        <div className="site-container">
          <SectionHeading index={indexOf("about")} label="Background" id="about-title" title="More than just writing code." />
          <div className="mt-14 grid gap-14 lg:mt-20 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-20">
            <div data-reveal>
              <p className="text-[clamp(1.35rem,2.4vw,1.85rem)] leading-[1.45] font-medium tracking-[-0.015em] text-balance">
                <span className="text-foreground">{summarySentences[0]}</span>{" "}
                <span className="text-muted">{summarySentences.slice(1).join(" ")}</span>
              </p>
              <Link href="/about" className="group mt-9 inline-flex items-center gap-1.5 text-sm font-semibold">
                More about how I work
                <ArrowUpRight className="size-4 text-accent transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
              </Link>
            </div>
            <div data-reveal style={revealDelay(100)}>
              <h3 className="font-mono text-[11px] tracking-[0.14em] text-subtle uppercase">Education</h3>
              <ol className="mt-4 border-t border-border">
                {education.map((ed) => (
                  <li key={ed.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 border-b border-border py-4">
                    <p className="font-semibold">
                      {ed.qualification}
                      {ed.fieldOfStudy ? <span className="font-normal text-muted"> · {ed.fieldOfStudy}</span> : null}
                    </p>
                    <p className="text-right font-mono text-xs text-subtle tabular-nums">
                      {ed.startDate ? formatRange(ed.startDate, ed.endDate, { precision: "year" }) : formatYear(ed.endDate)}
                    </p>
                    <p className="text-sm text-muted">{ed.institution}</p>
                    {ed.grade ? <p className="text-right font-mono text-xs text-foreground/80">{ed.grade}</p> : null}
                  </li>
                ))}
              </ol>
              <Link href="/education" className="mt-5 inline-block text-sm text-muted underline decoration-border-hover underline-offset-4 hover:text-foreground hover:decoration-accent">
                Education details
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── Contact ───────────── */}
      <section id="contact" aria-labelledby="contact-title" className="relative overflow-hidden border-t border-border/60 pt-[clamp(88px,11vw,144px)] pb-[clamp(72px,9vw,120px)]">
        <div aria-hidden="true" className="blueprint pointer-events-none absolute inset-0 opacity-60" />
        <div className="site-container relative">
          <p className="flex items-center gap-3 font-mono text-xs tracking-[0.18em] text-subtle uppercase" data-reveal>
            <span className="text-accent">{indexOf("contact")}</span>
            <span aria-hidden="true">/</span>
            Contact
            <span aria-hidden="true" className="h-px w-10 bg-border" />
          </p>
          <h2 id="contact-title" className="mt-6 max-w-4xl text-[clamp(2.4rem,6vw,4.6rem)] leading-[1] font-semibold tracking-[-0.04em] text-balance" data-reveal>
            Have an idea? <span className="text-accent">Let&apos;s build something.</span>
          </h2>
          <p className="mt-6 max-w-xl text-base leading-7 text-muted sm:text-lg" data-reveal>
            I&apos;m always interested in meaningful projects, technical discussions and opportunities to create something useful.
          </p>

          <div className="mt-12 flex flex-col gap-8 border-t border-border pt-8 lg:flex-row lg:items-center lg:justify-between" data-reveal>
            {profile?.email ? (
              <div className="flex min-w-0 flex-wrap items-center gap-3">
                <a
                  href={`mailto:${profile.email}`}
                  className="group inline-flex min-w-0 items-center gap-3 font-mono text-[clamp(1rem,2.2vw,1.4rem)] text-foreground"
                  data-track="CTA_CLICK"
                  data-track-label="home-email"
                >
                  <Mail className="size-5 shrink-0 text-accent" aria-hidden="true" />
                  <span className="truncate underline decoration-border-hover decoration-1 underline-offset-[6px] transition-colors group-hover:decoration-accent">
                    {profile.email}
                  </span>
                </a>
                <CopyEmail email={profile.email} />
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              {profile?.githubUrl ? (
                <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer" aria-label="GitHub (opens in a new tab)" className="grid size-12 place-items-center rounded-lg border border-border text-muted transition-colors hover:border-border-hover hover:text-foreground">
                  <GitHubIcon className="size-4" />
                </a>
              ) : null}
              {profile?.linkedinUrl ? (
                <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (opens in a new tab)" className="grid size-12 place-items-center rounded-lg border border-border text-muted transition-colors hover:border-border-hover hover:text-foreground">
                  <LinkedInIcon className="size-4" />
                </a>
              ) : null}
              <ButtonLink href="/contact" data-track="CTA_CLICK" data-track-label="home-write-message">
                Write a message
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </SectionNavProvider>
  );
}
