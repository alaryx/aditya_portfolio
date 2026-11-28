import type { Metadata } from "next";
import { Suspense } from "react";
import { ArrowUpRight, Mail } from "lucide-react";

import ContactForm from "@/components/sections/ContactForm";
import CopyEmail from "@/components/sections/CopyEmail";
import { GitHubIcon, LinkedInIcon } from "@/components/ui/icons";
import PageHeader from "@/components/ui/PageHeader";
import { getProfile, getPublicProjects } from "@/lib/services/public";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch about employment, freelance work, collaboration or a technical discussion.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const [profile, projects] = await Promise.all([getProfile(), getPublicProjects()]);
  const options = projects.map((p) => ({ slug: p.slug, title: p.title }));
  const email = profile?.email ?? "";

  const channels = [
    profile?.githubUrl ? { label: "GitHub", href: profile.githubUrl, Icon: GitHubIcon } : null,
    profile?.linkedinUrl ? { label: "LinkedIn", href: profile.linkedinUrl, Icon: LinkedInIcon } : null,
  ].filter((c): c is NonNullable<typeof c> => c !== null);

  return (
    <>
      <PageHeader
        index="06"
        label="Contact"
        title={
          <>
            Have an idea? <span className="text-accent">Let&apos;s build something.</span>
          </>
        }
        intro="I'm always interested in meaningful projects, technical discussions and opportunities to create something useful."
      />
      <section className="pb-24">
        <div className="site-container grid gap-10 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-14">
          <div className="space-y-3">
            {email ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface/60 p-4">
                <a href={`mailto:${email}`} className="group flex min-w-0 items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent">
                    <Mail className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-mono text-[10px] tracking-[0.14em] text-subtle uppercase">Email</span>
                    <span className="block truncate text-sm font-medium underline-offset-4 group-hover:underline">{email}</span>
                  </span>
                </a>
                <CopyEmail email={email} />
              </div>
            ) : null}
            {channels.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 rounded-xl border border-border p-4 transition-colors hover:border-border-hover"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-border text-muted transition-colors group-hover:text-foreground">
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-mono text-[10px] tracking-[0.14em] text-subtle uppercase">{label}</span>
                  <span className="block truncate text-sm">{href.replace(/^https?:\/\/(www\.)?/, "")}</span>
                </span>
                <ArrowUpRight className="size-4 shrink-0 text-subtle transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" aria-hidden="true" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            ))}
            <p className="px-1 pt-3 text-sm leading-6 text-subtle">
              Messages sent through the form are stored securely and read in my dashboard. Your email is only used to reply.
            </p>
          </div>
          <Suspense fallback={<div className="h-[560px] rounded-2xl border border-border bg-surface/60" />}>
            <ContactForm projects={options} email={email} />
          </Suspense>
        </div>
      </section>
    </>
  );
}
