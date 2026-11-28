import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, ExternalLink, FileText } from "lucide-react";

import ContactCta from "@/components/site/ContactCta";
import CloudMedia from "@/components/ui/CloudMedia";
import PageHeader from "@/components/ui/PageHeader";
import { formatMonthYear } from "@/lib/format";
import { getCertifications } from "@/lib/services/public";
import { revealDelay } from "@/lib/style";

export const metadata: Metadata = {
  title: "Certifications",
  description: "Completed certifications, including the Amazon Junior Software Developer program on Coursera.",
  alternates: { canonical: "/certifications" },
};

export default async function CertificationsPage() {
  const certifications = await getCertifications();
  return (
    <>
      <PageHeader label="Certifications" title="Certified, and verifiable where possible." intro="Verification links appear only where a real one exists." />
      <section className="pb-24">
        <div className="site-container grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {certifications.map((c, i) => (
            <article key={c.id} id={c.slug} className="flex scroll-mt-28 flex-col overflow-hidden rounded-2xl border border-border bg-surface/50 target:border-accent" data-reveal style={revealDelay(i * 70)}>
              {c.certificateMedia && c.certificateMedia.resourceType === "IMAGE" ? (
                <div className="relative aspect-[4/3] border-b border-border bg-elevated">
                  <CloudMedia asset={c.certificateMedia} alt={c.certificateMedia.altText ?? `${c.title} certificate`} fill sizes="(min-width: 1024px) 33vw, 100vw" />
                </div>
              ) : null}
              <div className="flex flex-1 flex-col p-6">
                <BadgeCheck className="size-5 text-accent" aria-hidden="true" />
                <h2 className="mt-4 text-lg font-semibold tracking-tight">{c.title}</h2>
                <p className="mt-1 text-sm text-muted">{c.issuer}</p>
                {c.description ? <p className="mt-4 text-sm leading-6 text-subtle">{c.description}</p> : null}
                {c.skills.length ? (
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {c.skills.map(({ skill }) => (
                      <li key={skill.slug}>
                        <Link href={`/skills/${skill.slug}`} className="rounded-md border border-border px-2 py-1 font-mono text-[11px] text-muted hover:text-foreground">
                          {skill.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
                  <p className="font-mono text-xs text-subtle">{formatMonthYear(c.issueDate)}</p>
                  <div className="flex gap-3">
                    {c.certificateMedia && c.certificateMedia.resourceType === "RAW" ? (
                      <a href={c.certificateMedia.secureUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky hover:underline">
                        <FileText className="size-3.5" aria-hidden="true" /> Certificate
                      </a>
                    ) : null}
                    {c.credentialUrl ? (
                      <a href={c.credentialUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky hover:underline">
                        Verify <ExternalLink className="size-3.5" aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
      <ContactCta />
    </>
  );
}
