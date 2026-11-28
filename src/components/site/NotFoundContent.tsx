import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";

export default function NotFoundContent() {
  return (
    <section className="page-top relative overflow-hidden pb-32">
      <div aria-hidden="true" className="blueprint pointer-events-none absolute inset-0" />
      <div className="site-container relative">
        <p className="font-mono text-sm text-accent">404 — route not found</p>
        <h1 className="mt-4 max-w-2xl text-[clamp(2.2rem,5vw,3.6rem)] leading-tight font-semibold tracking-[-0.03em]">
          This page didn&apos;t make it from code to creation.
        </h1>
        <pre className="mt-8 max-w-xl overflow-x-auto rounded-xl border border-border bg-surface p-5 font-mono text-[13px] leading-6" aria-hidden="true">
          <span className="text-[var(--syn-keyword)]">return</span> <span className="text-[var(--syn-tag)]">&lt;NotFound /&gt;</span>
          <span className="text-[var(--syn-punct)]">;</span>
        </pre>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/" className="inline-flex h-12 items-center gap-2 rounded-lg bg-accent px-6 text-sm font-semibold text-white hover:bg-accent-hover">
            <ArrowLeft className="size-4" aria-hidden="true" /> Back home
          </Link>
          <Link href="/projects" className="inline-flex h-12 items-center gap-2 rounded-lg border border-border px-6 text-sm font-semibold hover:border-border-hover">
            <Search className="size-4" aria-hidden="true" /> Browse projects
          </Link>
        </div>
      </div>
    </section>
  );
}
