import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Building2, CalendarRange, MapPin, UserRound } from "lucide-react";

import { EMPLOYMENT_LABEL, Highlights, Lifecycle, SkillTags, UserRoles } from "@/components/experience/ExperienceDetails";
import ContactCta from "@/components/site/ContactCta";
import DetailSkeleton from "@/components/site/DetailSkeleton";
import CloudMedia from "@/components/ui/CloudMedia";
import PageHeader from "@/components/ui/PageHeader";
import ProjectCard from "@/components/ui/ProjectCard";
import { formatRange } from "@/lib/format";
import { getExperienceBySlug, getExperienceSlugs } from "@/lib/services/public";

export async function generateStaticParams() {
  return (await getExperienceSlugs()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/experience/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const e = await getExperienceBySlug(slug);
  if (!e) return { title: "Experience not found", robots: { index: false } };
  return {
    title: `${e.role} — ${e.company}`,
    description: e.summary,
    alternates: { canonical: `/experience/${e.slug}` },
    openGraph: { type: "article", title: `${e.role} — ${e.company}`, description: e.summary, url: `/experience/${e.slug}` },
  };
}

async function ExperienceContent({ params }: Pick<PageProps<"/experience/[slug]">, "params">) {
  const { slug } = await params;
  const e = await getExperienceBySlug(slug);
  if (!e) notFound();

  const meta = [
    { Icon: CalendarRange, label: "Duration", value: formatRange(e.startDate, e.endDate, { current: e.current }) },
    { Icon: Building2, label: "Type", value: EMPLOYMENT_LABEL[e.employmentType] },
    ...(e.location ? [{ Icon: MapPin, label: "Location", value: e.location }] : []),
    ...(e.mentor ? [{ Icon: UserRound, label: "Mentor", value: e.mentor }] : []),
  ];

  return (
    <>
      <PageHeader label={e.company} title={e.role} intro={e.summary} back={{ href: "/experience", label: "All experience" }}>
        <dl className="hero-in mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" style={{ animationDelay: "220ms" }}>
          {meta.map(({ Icon, label, value }) => (
            <div key={label} className="rounded-xl border border-border bg-surface/50 p-4">
              <dt className="flex items-center gap-2 font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">
                <Icon className="size-3.5" aria-hidden="true" /> {label}
              </dt>
              <dd className="mt-2 text-sm text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
      </PageHeader>

      <div className="site-container grid gap-14 pb-24 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-14">
          <section aria-labelledby="desc-h" data-reveal>
            <h2 id="desc-h" className="font-mono text-xs tracking-[0.18em] text-subtle uppercase">
              <span className="text-accent">→</span> The role
            </h2>
            <p className="mt-5 text-lg leading-8 text-foreground/90">{e.description}</p>
            <div className="mt-8">
              <Lifecycle steps={e.lifecycle} />
            </div>
          </section>

          <section aria-label="Highlights" data-reveal>
            <Highlights experience={e} />
            <div className="mt-8">
              <UserRoles experience={e} />
            </div>
          </section>

          {e.responsibilities.length ? (
            <section aria-labelledby="resp-h" data-reveal>
              <h2 id="resp-h" className="font-mono text-xs tracking-[0.18em] text-subtle uppercase">
                <span className="text-accent">→</span> Responsibilities &amp; contributions
              </h2>
              <ul className="mt-5 space-y-3">
                {e.responsibilities.map((r) => (
                  <li key={r} className="flex gap-3 leading-7 text-muted">
                    <span aria-hidden="true" className="mt-[0.85em] h-px w-3 shrink-0 bg-accent" />
                    {r}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {e.achievements.length ? (
            <section aria-labelledby="ach-h" data-reveal>
              <h2 id="ach-h" className="font-mono text-xs tracking-[0.18em] text-subtle uppercase">
                <span className="text-accent">→</span> Outcomes
              </h2>
              <ul className="mt-5 space-y-3">
                {e.achievements.map((a) => (
                  <li key={a} className="rounded-xl border border-accent/25 bg-accent-soft/25 p-4 leading-7 text-foreground/90">
                    {a}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {e.mediaAsset ? (
            <section aria-label="Media" data-reveal>
              <div className="overflow-hidden rounded-xl border border-border">
                <CloudMedia asset={e.mediaAsset} />
              </div>
            </section>
          ) : null}
        </div>

        <aside className="space-y-8 lg:sticky lg:top-[calc(var(--nav-height)+32px)] lg:self-start">
          <div data-reveal>
            <p className="font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">Technologies</p>
            <div className="mt-3">
              <SkillTags experience={e} />
            </div>
          </div>
        </aside>
      </div>

      {e.projects.length ? (
        <section aria-labelledby="exp-projects" className="border-t border-border/60 py-20">
          <div className="site-container">
            <h2 id="exp-projects" className="font-mono text-xs tracking-[0.18em] text-subtle uppercase">
              <span className="text-accent">→</span> Projects from this role
            </h2>
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {e.projects.map(({ project }) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <ContactCta />
    </>
  );
}

/** The URL-specific part streams behind a boundary so navigations stay instant (Cache Components). */
export default function ExperienceDetailPage({ params }: PageProps<"/experience/[slug]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <ExperienceContent params={params} />
    </Suspense>
  );
}
