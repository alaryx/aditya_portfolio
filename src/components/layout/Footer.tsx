import Link from "next/link";
import { ArrowUp, Mail } from "lucide-react";

import CurrentYear from "@/components/layout/CurrentYear";
import { GitHubIcon, LinkedInIcon } from "@/components/ui/icons";
import { primaryNav, secondaryNav } from "@/config/navigation";
import { getProfile, getSettings } from "@/lib/services/public";

export default async function Footer() {
  const [profile, settings] = await Promise.all([getProfile(), getSettings()]);

  return (
    <footer className="border-t border-border pb-16 min-[1360px]:pb-0 print:hidden">
      <div className="site-container grid gap-10 py-14 md:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <p className="font-mono text-lg font-medium text-foreground">
            AKS<span className="text-accent">.</span>
          </p>
          <p className="mt-3 max-w-xs text-sm leading-6 text-muted">{settings.footer.tagline}</p>
          <div className="mt-5 flex items-center gap-2">
            {profile?.githubUrl ? (
              <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer" aria-label="GitHub profile (opens in a new tab)" className="inline-flex size-10 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:border-border-hover hover:text-foreground">
                <GitHubIcon className="size-4" />
              </a>
            ) : null}
            {profile?.linkedinUrl ? (
              <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn profile (opens in a new tab)" className="inline-flex size-10 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:border-border-hover hover:text-foreground">
                <LinkedInIcon className="size-4" />
              </a>
            ) : null}
            {profile?.email ? (
              <a href={`mailto:${profile.email}`} aria-label="Send an email" className="inline-flex size-10 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:border-border-hover hover:text-foreground">
                <Mail className="size-4" aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </div>
        <nav aria-label="Footer — explore">
          <p className="font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">Explore</p>
          <ul className="mt-4 space-y-2.5">
            {primaryNav.slice(1).map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-sm text-muted transition-colors hover:text-foreground">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Footer — more">
          <p className="font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">More</p>
          <ul className="mt-4 space-y-2.5">
            {secondaryNav.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-sm text-muted transition-colors hover:text-foreground">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="site-container flex flex-wrap items-center justify-between gap-4 border-t border-border/60 py-6">
        <p className="font-mono text-xs text-subtle">
          © <CurrentYear /> {profile?.name ?? "Aditya Kumar Singh"}
        </p>
        <a href="#top" className="group inline-flex items-center gap-2 rounded-md text-sm text-muted transition-colors hover:text-foreground">
          Back to top
          <ArrowUp className="size-4 transition-transform duration-200 group-hover:-translate-y-0.5" aria-hidden="true" />
        </a>
      </div>
    </footer>
  );
}
