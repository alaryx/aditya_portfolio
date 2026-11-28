import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Award, Briefcase, ExternalLink } from "lucide-react";

import ContactCta from "@/components/site/ContactCta";
import DetailSkeleton from "@/components/site/DetailSkeleton";
import PageHeader from "@/components/ui/PageHeader";
import ProjectCard from "@/components/ui/ProjectCard";
import { formatRange } from "@/lib/format";
import { getSkillBySlug, getSkillSlugs } from "@/lib/services/public";

export async function generateStaticParams() {
  return (await getSkillSlugs()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/skills/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const skill = await getSkillBySlug(slug);
  if (!skill) return { title: "Technology not found", robots: { index: false } };
  const description = `${skill.name}${skill.description ? ` — ${skill.description}` : ""} Where Aditya has used it: ${skill.projects.length} project(s), ${skill.experiences.length} role(s).`;
  return { title: `${skill.name}`, description, alternates: { canonical: `/skills/${skill.slug}` } };
}

async function SkillContent({ params }: Pick<PageProps<"/skills/[slug]">, "params">) {
  const { slug } = await params;
  const skill = await getSkillBySlug(slug);
  if (!skill) notFound();

  const uses = skill.projects.length + skill.experiences.length + skill.certifications.length;

  return (
    <>
      <PageHeader label={skill.category.name} title={skill.name} intro={skill.description ?? undefined} back={{ href: "/skills", label: "All skills" }}>
        {skill.officialUrl ? (
          <a
            href={skill.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hero-in mt-6 inline-flex items-center gap-2 rounded-md text-sm font-semibold text-sky hover:underline"
            style={{ animationDelay: "220ms" }}
          >
            Official documentation <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        ) : null}
      </PageHeader>

      <div className="site-container grid gap-14 pb-24 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <section aria-labelledby="relevance-h" data-reveal>
            <h2 id="relevance-h" className="font-mono text-xs tracking-[0.18em] text-subtle uppercase">
              <span className="text-accent">→</span> How it fits my work
            </h2>
            <p className="mt-5 text-lg leading-8 text-foreground/90">
              {uses
                ? `I've used ${skill.name} in ${[
                    skill.projects.length ? `${skill.projects.length} project${skill.projects.length > 1 ? "s" : ""}` : null,
                    skill.experiences.length ? `${skill.experiences.length} professional role${skill.experiences.length > 1 ? "s" : ""}` : null,
                    skill.certifications.length ? `${skill.certifications.length} certification${skill.certifications.length > 1 ? "s" : ""}` : null,
                  ]
                    .filter(Boolean)
                    .join(", ")} listed on this site.`
                : `${skill.name} is part of my toolkit, but it isn't tied to a project featured on this site yet.`}
            </p>
          </section>

          {skill.experiences.length ? (
            <section aria-labelledby="exp-h" className="mt-14" data-reveal>
              <h2 id="exp-h" className="font-mono text-xs tracking-[0.18em] text-subtle uppercase">
                <span className="text-accent">→</span> Professional experience
              </h2>
              <ul className="mt-5 space-y-3">
                {skill.experiences.map(({ experience: e }) => (
                  <li key={e.slug}>
                    <Link href={`/experience/${e.slug}`} className="group flex items-start gap-4 rounded-xl border border-border p-5 transition-colors hover:border-border-hover">
                      <Briefcase className="mt-0.5 size-5 text-accent" aria-hidden="true" />
                      <span className="flex-1">
                        <span className="block font-semibold">{e.role}</span>
                        <span className="mt-1 block text-sm text-muted">
                          {e.company} · {formatRange(e.startDate, e.endDate, { current: e.current })}
                        </span>
                      </span>
                      <ArrowUpRight className="size-4 text-subtle transition-colors group-hover:text-foreground" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {skill.projects.length ? (
            <section aria-labelledby="proj-h" className="mt-14">
              <h2 id="proj-h" className="font-mono text-xs tracking-[0.18em] text-subtle uppercase" data-reveal>
                <span className="text-accent">→</span> Projects
              </h2>
              <div className="mt-5 grid gap-6 md:grid-cols-2">
                {skill.projects.map(({ project }) => (
                  <ProjectCard key={project.id} project={project} maxTags={4} />
                ))}
              </div>
            </section>
          ) : null}

          {skill.certifications.length ? (
            <section aria-labelledby="cert-h" className="mt-14" data-reveal>
              <h2 id="cert-h" className="font-mono text-xs tracking-[0.18em] text-subtle uppercase">
                <span className="text-accent">→</span> Certifications
              </h2>
              <ul className="mt-5 space-y-3">
                {skill.certifications.map(({ certification: c }) => (
                  <li key={c.slug}>
                    <Link href={`/certifications#${c.slug}`} className="flex items-center gap-4 rounded-xl border border-border p-5 transition-colors hover:border-border-hover">
                      <Award className="size-5 text-accent" aria-hidden="true" />
                      <span>
                        <span className="block font-semibold">{c.title}</span>
                        <span className="text-sm text-muted">{c.issuer}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <aside className="lg:sticky lg:top-[calc(var(--nav-height)+32px)] lg:self-start" data-reveal>
          <div className="rounded-2xl border border-border bg-surface p-6">
            <p className="font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">Related technologies</p>
            {skill.related.length ? (
              <ul className="mt-4 flex flex-wrap gap-2">
                {skill.related.map((r) => (
                  <li key={r.slug}>
                    <Link href={`/skills/${r.slug}`} className="inline-flex rounded-md border border-border px-2.5 py-1.5 text-[13px] text-muted transition-colors hover:border-accent/50 hover:text-foreground">
                      {r.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted">None linked yet.</p>
            )}
          </div>
        </aside>
      </div>

      <ContactCta />
    </>
  );
}

/** The URL-specific part streams behind a boundary so navigations stay instant (Cache Components). */
export default function SkillPage({ params }: PageProps<"/skills/[slug]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <SkillContent params={params} />
    </Suspense>
  );
}
