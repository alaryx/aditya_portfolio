import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";

import ContactCta from "@/components/site/ContactCta";
import DetailSkeleton from "@/components/site/DetailSkeleton";
import CloudMedia from "@/components/ui/CloudMedia";
import PageHeader from "@/components/ui/PageHeader";
import { formatMonthYear } from "@/lib/format";
import { getAchievementBySlug, getAchievements } from "@/lib/services/public";

export async function generateStaticParams() {
  return (await getAchievements()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/achievements/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const a = await getAchievementBySlug(slug);
  if (!a) return { title: "Achievement not found", robots: { index: false } };
  const title = `${a.outcome ? `${a.outcome} — ` : ""}${a.organisation}`;
  return { title, description: a.description, alternates: { canonical: `/achievements/${a.slug}` } };
}

async function AchievementContent({ params }: Pick<PageProps<"/achievements/[slug]">, "params">) {
  const { slug } = await params;
  const a = await getAchievementBySlug(slug);
  if (!a) notFound();

  return (
    <>
      <PageHeader label={`${a.outcome ? `${a.outcome} · ` : ""}${a.organisation}`} title={a.title} intro={a.description} back={{ href: "/achievements", label: "All achievements" }}>
        <dl className="hero-in mt-8 flex flex-wrap gap-x-10 gap-y-4" style={{ animationDelay: "220ms" }}>
          <div>
            <dt className="font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">Category</dt>
            <dd className="mt-1 text-sm">{a.category}</dd>
          </div>
          {a.date ? (
            <div>
              <dt className="font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">Date</dt>
              <dd className="mt-1 text-sm">{formatMonthYear(a.date)}</dd>
            </div>
          ) : null}
        </dl>
      </PageHeader>
      <div className="site-container space-y-10 pb-24">
        {a.mediaAsset ? (
          <div className="max-w-3xl overflow-hidden rounded-xl border border-border" data-reveal>
            <CloudMedia asset={a.mediaAsset} />
          </div>
        ) : null}
        {a.project ? (
          <Link href={`/projects/${a.project.slug}`} className="group inline-flex items-center gap-2 rounded-xl border border-border px-5 py-4 transition-colors hover:border-border-hover" data-reveal>
            <span>
              <span className="block font-mono text-[10px] text-subtle uppercase">Project</span>
              <span className="font-semibold">{a.project.title}</span>
            </span>
            <ArrowUpRight className="size-4 text-accent" aria-hidden="true" />
          </Link>
        ) : null}
      </div>
      <ContactCta />
    </>
  );
}

/** The URL-specific part streams behind a boundary so navigations stay instant (Cache Components). */
export default function AchievementPage({ params }: PageProps<"/achievements/[slug]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <AchievementContent params={params} />
    </Suspense>
  );
}
