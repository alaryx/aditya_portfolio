import type { CSSProperties } from "react";
import { ArrowDownRight, Mail } from "lucide-react";

import CodeToCreation from "@/components/animations/CodeToCreation";
import { ButtonLink } from "@/components/ui/Button";

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

export default function Hero({ name }: { name: string }) {
  return (
    <section id="home" aria-labelledby="hero-title" className="relative overflow-hidden pt-[calc(var(--nav-height)+40px)] pb-20 lg:min-h-[100svh] lg:pb-16">
      {/* Background: a faint blueprint grid — the drafting table the product is built on. */}
      <div aria-hidden="true" className="blueprint pointer-events-none absolute inset-0" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[10%] right-[-10%] h-[520px] w-[620px] rounded-full bg-accent/[0.07] blur-[120px]"
      />

      <div className="site-container relative grid items-center gap-14 lg:min-h-[calc(100svh-var(--nav-height)-56px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:gap-12">
        <div className="max-w-xl">
          <p className="hero-in inline-flex items-center gap-2.5 rounded-full border border-border bg-surface/70 py-1.5 pr-3.5 pl-2.5 font-mono text-[11px] text-muted" style={delay(0)}>
            <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
            B.Tech CSE · BIT Jaipur · 2024–28
          </p>

          <p className="hero-in mt-8 font-mono text-sm text-accent" style={delay(80)}>
            Hello, I&apos;m {name}.
          </p>

          <h1
            id="hero-title"
            className="hero-in mt-4 text-[clamp(2.5rem,5.4vw,4.35rem)] leading-[0.98] font-bold tracking-[-0.04em] text-foreground uppercase"
            style={delay(140)}
          >
            I build <span className="text-accent">digital</span>
            <br />
            experiences that
            <br />
            <span className="text-accent">work.</span>
          </h1>

          <p className="hero-in mt-7 max-w-[34rem] text-base leading-7 text-muted sm:text-lg sm:leading-8" style={delay(220)}>
            I&apos;m a Computer Science student and Full-Stack Developer passionate about engineering meaningful digital products through
            thoughtful design and technology.
          </p>

          <div className="hero-in mt-9 flex flex-wrap items-center gap-3" style={delay(300)}>
            <ButtonLink href="#work" data-track="CTA_CLICK" data-track-label="hero-explore-work">
              Explore My Work
              <ArrowDownRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5" aria-hidden="true" />
            </ButtonLink>
            <ButtonLink href="/contact" variant="secondary" data-track="CTA_CLICK" data-track-label="hero-get-in-touch">
              <Mail className="size-4" aria-hidden="true" />
              Get In Touch
            </ButtonLink>
          </div>

          <dl className="hero-in mt-12 grid max-w-md grid-cols-3 gap-4 border-t border-border pt-6" style={delay(380)}>
            {[
              ["Focus", "Full-stack"],
              ["Core", "React · Next.js"],
              ["Backend", "Node · Mongo"],
            ].map(([term, value]) => (
              <div key={term}>
                <dt className="font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">{term}</dt>
                <dd className="mt-1.5 text-sm font-medium text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <CodeToCreation />
      </div>
    </section>
  );
}
