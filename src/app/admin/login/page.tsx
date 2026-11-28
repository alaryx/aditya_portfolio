import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Sign in · Admin", robots: { index: false, follow: false } };

/** No registration exists — the admin account is created with `npm run admin:create`. */
export default function LoginPage() {
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden px-4">
      <div aria-hidden="true" className="blueprint pointer-events-none absolute inset-0" />
      <div className="relative w-full max-w-sm rounded-2xl border border-border bg-surface/80 p-8 backdrop-blur">
        <Link href="/" className="font-mono text-lg font-medium">
          AKS<span className="text-accent">.</span>
        </Link>
        <h1 className="mt-6 text-2xl font-semibold tracking-tight">Dashboard sign in</h1>
        <p className="mt-1.5 text-sm text-muted">Private content management for the portfolio.</p>
        <Suspense fallback={<div className="mt-8 h-[220px]" />}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
