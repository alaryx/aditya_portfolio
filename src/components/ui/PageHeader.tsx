import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";

type PageHeaderProps = {
  index?: string;
  label: string;
  title: ReactNode;
  intro?: ReactNode;
  back?: { href: string; label: string };
  children?: ReactNode;
};

/** Header used by every dedicated page — same identifier language as the home sections. */
export default function PageHeader({ index, label, title, intro, back, children }: PageHeaderProps) {
  return (
    <header className="page-top relative overflow-hidden pb-12 sm:pb-16">
      <div aria-hidden="true" className="blueprint pointer-events-none absolute inset-0 opacity-70 print:hidden" />
      <div className="site-container relative">
        {back ? (
          <Link
            href={back.href}
            className="group mb-8 inline-flex items-center gap-2 rounded-md font-mono text-xs tracking-[0.08em] text-muted uppercase transition-colors hover:text-foreground print:hidden"
          >
            <ArrowLeft className="size-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true" />
            {back.label}
          </Link>
        ) : null}
        <p className="hero-in flex items-center gap-3 font-mono text-xs tracking-[0.18em] text-subtle uppercase">
          {index ? <span className="text-accent">{index}</span> : null}
          {index ? <span aria-hidden="true">/</span> : null}
          <span>{label}</span>
          <span aria-hidden="true" className="h-px w-10 bg-border" />
        </p>
        <h1 className="hero-in mt-5 max-w-4xl text-[clamp(2.3rem,5.6vw,4.2rem)] leading-[1.02] font-semibold tracking-[-0.035em] text-balance text-foreground" style={{ animationDelay: "80ms" }}>
          {title}
        </h1>
        {intro ? (
          <div className="hero-in mt-6 max-w-2xl text-base leading-7 text-muted sm:text-lg sm:leading-8" style={{ animationDelay: "160ms" }}>
            {intro}
          </div>
        ) : null}
        {children}
      </div>
    </header>
  );
}
