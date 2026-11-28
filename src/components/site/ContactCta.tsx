import { ArrowUpRight } from "lucide-react";

import { ButtonLink } from "@/components/ui/Button";

type ContactCtaProps = {
  title?: string;
  body?: string;
  href?: string;
  label?: string;
};

export default function ContactCta({
  title = "Have an idea? Let's build something.",
  body = "I'm always interested in meaningful projects, technical discussions and opportunities to create something useful.",
  href = "/contact",
  label = "Get In Touch",
}: ContactCtaProps) {
  return (
    <section aria-label="Contact" className="section-padding relative overflow-hidden border-t border-border/60 print:hidden">
      <div aria-hidden="true" className="blueprint pointer-events-none absolute inset-0 opacity-60" />
      <div className="site-container relative flex flex-col items-start gap-8 lg:flex-row lg:items-end lg:justify-between" data-reveal>
        <div className="max-w-2xl">
          <p className="font-mono text-xs tracking-[0.18em] text-subtle uppercase">
            <span className="text-accent">→</span> Contact
          </p>
          <h2 className="mt-4 text-[clamp(2rem,4.6vw,3.4rem)] leading-[1.06] font-semibold tracking-[-0.03em] text-balance">{title}</h2>
          <p className="mt-5 text-base leading-7 text-muted sm:text-lg">{body}</p>
        </div>
        <ButtonLink href={href} data-track="CTA_CLICK" data-track-label="contact-cta">
          {label}
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </ButtonLink>
      </div>
    </section>
  );
}
