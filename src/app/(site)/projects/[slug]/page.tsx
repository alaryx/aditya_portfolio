import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowUpRight, Briefcase, MessageSquare, Trophy } from "lucide-react";

import ArchitectureDiagram from "@/components/projects/ArchitectureDiagram";
import MediaGallery from "@/components/projects/MediaGallery";
import ProjectPreview from "@/components/projects/ProjectPreview";
import ContactCta from "@/components/site/ContactCta";
import DetailSkeleton from "@/components/site/DetailSkeleton";
import { ButtonLink } from "@/components/ui/Button";
import { GitHubIcon } from "@/components/ui/icons";
import PageHeader from "@/components/ui/PageHeader";
import ProjectCard from "@/components/ui/ProjectCard";
import { formatRange, siteUrl } from "@/lib/format";
import { jsonLd as jsonLdHtml } from "@/lib/json-ld";
import { getProjectBySlug, getPublicProjectSlugs } from "@/lib/services/public";

export async function generateStaticParams() {
  const slugs = await getPublicProjectSlugs();
  return slugs.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) return { title: "Project not found", robots: { index: false } };
  const title = project.seoTitle ?? `${project.title} — ${project.category}`;
  const description = project.seoDescription ?? project.shortDescription;
  const image = project.media.find((m) => m.asset.resourceType === "IMAGE");
  return {
    title,
    description,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: {
      type: "article",
      title,
      description,
      url: `/projects/${project.slug}`,
      images: image ? [{ url: image.asset.secureUrl, width: image.asset.width ?? undefined, height: image.asset.height ?? undefined, alt: image.altText ?? project.title }] : undefined,
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description },
  };
}

function Block({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-28 border-t border-border/60 py-12 first:border-t-0 first:pt-0" data-reveal>
      <h2 id={`${id}-h`} className="font-mono text-xs tracking-[0.18em] text-subtle uppercase">
        <span className="text-accent">→</span> {label}
      </h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function List({ items, tone }: { items: string[]; tone: string }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3 leading-7 text-muted">
          <span aria-hidden="true" className="mt-[0.85em] h-px w-3 shrink-0" style={{ backgroundColor: tone }} />
          {item}
        </li>
      ))}
    </ul>
  );
}

async function ProjectContent({ params }: Pick<PageProps<"/projects/[slug]">, "params">) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) notFound();

  const tone = project.accentColor ?? "#4F7DFF";
  const heroMedia = project.media.filter((m) => m.mediaType !== "GALLERY" && m.asset.resourceType !== "RAW");
  const gallery = project.media.filter((m) => m.mediaType === "GALLERY" && m.asset.resourceType !== "RAW");
  const timeline = formatRange(project.startDate, project.endDate);

  const sections = [
    { id: "overview", label: "Overview", show: true },
    { id: "problem", label: "Problem & solution", show: Boolean(project.problemStatement || project.proposedSolution) },
    { id: "architecture", label: "Architecture", show: Boolean(project.architecture) },
    { id: "features", label: "Key features", show: project.keyFeatures.length > 0 },
    { id: "implementation", label: "Technical implementation", show: project.contributions.length > 0 },
    { id: "stack", label: "Technologies", show: project.skills.length > 0 },
    { id: "concepts", label: "CS concepts", show: project.csConcepts.length > 0 },
    { id: "challenges", label: "Challenges", show: project.technicalChallenges.length > 0 },
    { id: "decisions", label: "Engineering decisions", show: project.engineeringDecisions.length > 0 },
    { id: "learnings", label: "Learnings", show: project.learnings.length > 0 },
    { id: "gallery", label: "Gallery", show: gallery.length > 0 },
  ].filter((s) => s.show);

  const jsonLdData = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.title,
    description: project.shortDescription,
    genre: project.category,
    url: siteUrl(`/projects/${project.slug}`),
    keywords: project.skills.map((s) => s.skill.name).join(", "),
    ...(project.githubUrl ? { codeRepository: project.githubUrl } : {}),
    author: { "@type": "Person", name: "Aditya Kumar Singh" },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(jsonLdData)} />
      <PageHeader label={project.category} title={project.title} intro={project.shortDescription} back={{ href: "/projects", label: "All projects" }}>
        <dl className="hero-in mt-8 flex flex-wrap gap-x-10 gap-y-4" style={{ animationDelay: "220ms" }}>
          {project.role ? (
            <div>
              <dt className="font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">Role</dt>
              <dd className="mt-1 text-sm text-foreground">{project.role}</dd>
            </div>
          ) : null}
          {timeline ? (
            <div>
              <dt className="font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">Timeline</dt>
              <dd className="mt-1 text-sm text-foreground">{timeline}</dd>
            </div>
          ) : null}
          {project.status === "ARCHIVED" ? (
            <div>
              <dt className="font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">Status</dt>
              <dd className="mt-1 text-sm text-foreground">Archived</dd>
            </div>
          ) : null}
        </dl>
        <div className="hero-in mt-8 flex flex-wrap gap-3" style={{ animationDelay: "280ms" }}>
          {project.liveUrl ? (
            <ButtonLink href={project.liveUrl} target="_blank" rel="noopener noreferrer" data-track="CTA_CLICK" data-track-label={`live:${project.slug}`}>
              Live website <ArrowUpRight className="size-4" aria-hidden="true" />
            </ButtonLink>
          ) : null}
          {project.githubUrl ? (
            <ButtonLink href={project.githubUrl} target="_blank" rel="noopener noreferrer" variant="secondary" data-track="CTA_CLICK" data-track-label={`github:${project.slug}`}>
              <GitHubIcon className="size-4" /> Repository
            </ButtonLink>
          ) : null}
          <ButtonLink href={`/contact?project=${project.slug}`} variant={project.liveUrl || project.githubUrl ? "ghost" : "secondary"} data-track="CTA_CLICK" data-track-label={`discuss:${project.slug}`}>
            <MessageSquare className="size-4" aria-hidden="true" /> Discuss a similar project
          </ButtonLink>
        </div>
      </PageHeader>

      {/* Hero media */}
      <div className="site-container" data-reveal>
        <div className="mx-auto max-w-5xl">
          <ProjectPreview project={{ ...project, media: heroMedia }} sizes="(min-width: 1024px) 1024px, 100vw" />
        </div>
      </div>

      <div className="site-container mt-20 grid gap-12 pb-24 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="Case study sections" className="hidden lg:block">
          <ol className="sticky top-[calc(var(--nav-height)+32px)] space-y-1 border-l border-border">
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="-ml-px block border-l border-transparent py-1.5 pl-4 text-sm text-muted transition-colors hover:border-accent hover:text-foreground">
                  {s.label}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <article className="min-w-0 max-w-3xl">
          <Block id="overview" label="Overview">
            <p className="text-lg leading-8 text-foreground/90">{project.fullDescription}</p>
          </Block>

          {project.problemStatement || project.proposedSolution ? (
            <Block id="problem" label="Problem & solution">
              <div className="grid gap-4 sm:grid-cols-2">
                {project.problemStatement ? (
                  <div className="rounded-xl border border-border p-5">
                    <p className="font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">Problem</p>
                    <p className="mt-3 leading-7 text-muted">{project.problemStatement}</p>
                  </div>
                ) : null}
                {project.proposedSolution ? (
                  <div className="rounded-xl border p-5" style={{ borderColor: `${tone}55`, backgroundColor: `${tone}0d` }}>
                    <p className="font-mono text-[10px] tracking-[0.16em] uppercase" style={{ color: tone }}>
                      Solution
                    </p>
                    <p className="mt-3 leading-7 text-foreground/90">{project.proposedSolution}</p>
                  </div>
                ) : null}
              </div>
            </Block>
          ) : null}

          {project.architecture ? (
            <Block id="architecture" label="Architecture">
              <ArchitectureDiagram architecture={project.architecture} title={project.title} />
            </Block>
          ) : null}

          {project.keyFeatures.length ? (
            <Block id="features" label="Key features">
              <List items={project.keyFeatures} tone={tone} />
            </Block>
          ) : null}

          {project.contributions.length ? (
            <Block id="implementation" label="Technical implementation">
              <List items={project.contributions} tone={tone} />
            </Block>
          ) : null}

          {project.skills.length ? (
            <Block id="stack" label="Technologies">
              <ul className="flex flex-wrap gap-2">
                {project.skills.map(({ skill }) => (
                  <li key={skill.slug}>
                    <Link
                      href={`/skills/${skill.slug}`}
                      className="inline-flex flex-col rounded-lg border border-border px-3.5 py-2 transition-colors hover:border-accent/50 hover:bg-accent-soft/40"
                    >
                      <span className="text-sm font-medium text-foreground">{skill.name}</span>
                      <span className="font-mono text-[10px] text-subtle">{skill.category.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Block>
          ) : null}

          {project.csConcepts.length ? (
            <Block id="concepts" label="CS concepts">
              <ul className="flex flex-wrap gap-2">
                {project.csConcepts.map((c) => (
                  <li key={c} className="rounded-md border border-border bg-background px-3 py-1.5 font-mono text-xs text-muted">
                    {c}
                  </li>
                ))}
              </ul>
            </Block>
          ) : null}

          {project.technicalChallenges.length ? (
            <Block id="challenges" label="Challenges">
              <List items={project.technicalChallenges} tone={tone} />
            </Block>
          ) : null}
          {project.engineeringDecisions.length ? (
            <Block id="decisions" label="Engineering decisions">
              <List items={project.engineeringDecisions} tone={tone} />
            </Block>
          ) : null}
          {project.learnings.length ? (
            <Block id="learnings" label="Learnings">
              <List items={project.learnings} tone={tone} />
            </Block>
          ) : null}

          {gallery.length ? (
            <Block id="gallery" label="Gallery">
              <MediaGallery items={gallery} title={project.title} />
            </Block>
          ) : null}

          {project.experiences.length || project.achievements.length ? (
            <div className="mt-4 grid gap-3 border-t border-border/60 pt-10 sm:grid-cols-2">
              {project.experiences.map(({ experience: e }) => (
                <Link key={e.slug} href={`/experience/${e.slug}`} className="group flex items-start gap-3 rounded-xl border border-border p-4 transition-colors hover:border-border-hover">
                  <Briefcase className="mt-0.5 size-4 text-accent" aria-hidden="true" />
                  <span>
                    <span className="block font-mono text-[10px] text-subtle uppercase">Built during</span>
                    <span className="text-sm text-foreground">
                      {e.role} — {e.company}
                    </span>
                  </span>
                </Link>
              ))}
              {project.achievements.map((a) => (
                <Link key={a.slug} href={`/achievements/${a.slug}`} className="group flex items-start gap-3 rounded-xl border border-border p-4 transition-colors hover:border-border-hover">
                  <Trophy className="mt-0.5 size-4 text-accent" aria-hidden="true" />
                  <span>
                    <span className="block font-mono text-[10px] text-subtle uppercase">{a.outcome ?? "Recognition"}</span>
                    <span className="text-sm text-foreground">{a.organisation}</span>
                  </span>
                </Link>
              ))}
            </div>
          ) : null}
        </article>
      </div>

      {project.related.length ? (
        <section aria-labelledby="related-title" className="border-t border-border/60 py-20">
          <div className="site-container">
            <h2 id="related-title" className="font-mono text-xs tracking-[0.18em] text-subtle uppercase">
              <span className="text-accent">→</span> Related projects
            </h2>
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {project.related.map((p) => (
                <ProjectCard key={p.id} project={p} maxTags={4} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <ContactCta title="Building something similar?" body={`Tell me about it — I'll get back to you about ${project.title}-style work.`} href={`/contact?project=${project.slug}`} label="Discuss a similar project" />
    </>
  );
}

/** The URL-specific part streams behind a boundary so navigations stay instant (Cache Components). */
export default function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <ProjectContent params={params} />
    </Suspense>
  );
}
