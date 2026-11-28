import type { ReactNode } from "react";

type SectionHeadingProps = {
  index: string;
  label: string;
  title: ReactNode;
  intro?: ReactNode;
  id?: string;
  className?: string;
};

export default function SectionHeading({ index, label, title, intro, id, className = "" }: SectionHeadingProps) {
  return (
    <header className={`max-w-3xl ${className}`} data-reveal>
      <p className="flex items-center gap-3 font-mono text-xs tracking-[0.18em] text-subtle uppercase">
        <span className="text-accent">{index}</span>
        <span aria-hidden="true">/</span>
        <span>{label}</span>
        <span aria-hidden="true" className="h-px w-10 bg-border" />
      </p>
      <h2
        id={id}
        className="mt-5 text-[clamp(2rem,4.6vw,3.4rem)] leading-[1.06] font-semibold tracking-[-0.03em] text-foreground text-balance"
      >
        {title}
      </h2>
      {intro ? <p className="mt-5 max-w-2xl text-base leading-7 text-muted sm:text-lg sm:leading-8">{intro}</p> : null}
    </header>
  );
}
