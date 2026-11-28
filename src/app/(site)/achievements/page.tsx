import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Award, BadgeCheck, Trophy } from "lucide-react";

import ContactCta from "@/components/site/ContactCta";
import PageHeader from "@/components/ui/PageHeader";
import SectionLink from "@/components/ui/SectionLink";
import { formatMonthYear } from "@/lib/format";
import { getAchievements, getCertifications } from "@/lib/services/public";
import { revealDelay } from "@/lib/style";

export const metadata: Metadata = {
  title: "Achievements",
  description: "Hackathon results and certifications.",
  alternates: { canonical: "/achievements" },
};

export default async function AchievementsPage() {
  const [achievements, certifications] = await Promise.all([getAchievements(), getCertifications()]);

  return (
    <>
      <PageHeader index="05" label="Achievements" title="Recognition and certifications." intro="Verified results only — no invented certificate IDs or links." />

      <section aria-label="Achievements" className="pb-20">
        <div className="site-container grid gap-6 lg:grid-cols-2 lg:gap-8">
          {achievements.map((a, i) => {
            const winner = a.outcome === "Winner";
            const Icon = winner ? Trophy : Award;
            return (
              <article
                key={a.id}
                data-reveal
                style={revealDelay(i * 90)}
                className={`group relative overflow-hidden rounded-2xl border p-7 transition-colors sm:p-9 ${winner ? "border-accent/35 bg-accent-soft/25 hover:border-accent/60" : "border-border bg-surface/50 hover:border-border-hover"}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <p className={`font-mono text-[11px] tracking-[0.14em] uppercase ${winner ? "text-sky" : "text-subtle"}`}>
                    {a.outcome ? `${a.outcome} · ` : ""}
                    {a.organisation}
                  </p>
                  <Icon className={`size-5 shrink-0 ${winner ? "text-accent" : "text-subtle"}`} aria-hidden="true" />
                </div>
                <h2 className="mt-8 text-2xl font-semibold tracking-tight sm:text-[1.75rem]">
                  <Link href={`/achievements/${a.slug}`} className="after:absolute after:inset-0 after:content-['']">
                    {a.title}
                  </Link>
                </h2>
                <p className="mt-3 max-w-md leading-7 text-muted">{a.description}</p>
                <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold">
                  Details <ArrowUpRight className="size-4 text-accent" aria-hidden="true" />
                </span>
              </article>
            );
          })}
        </div>
      </section>

      {certifications.length ? (
        <section aria-labelledby="certs-h" className="border-t border-border/60 py-20">
          <div className="site-container grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14">
            <div data-reveal>
              <h2 id="certs-h" className="font-mono text-[11px] tracking-[0.14em] text-subtle uppercase">
                Certifications
              </h2>
              <div className="mt-4">
                <SectionLink href="/certifications">All certifications</SectionLink>
              </div>
            </div>
            <ol className="border-t border-border">
              {certifications.map((c) => (
                <li key={c.id} className="group grid grid-cols-[1fr_auto] items-center gap-4 border-b border-border py-5 transition-colors hover:border-border-hover sm:grid-cols-[1.75rem_1fr_auto]" data-reveal>
                  <BadgeCheck className="hidden size-4 text-subtle transition-colors group-hover:text-accent sm:block" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">{c.title}</p>
                    <p className="mt-1 text-sm text-muted">{c.issuer}</p>
                  </div>
                  <p className="font-mono text-xs text-subtle">{formatMonthYear(c.issueDate)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ) : null}

      <ContactCta />
    </>
  );
}
