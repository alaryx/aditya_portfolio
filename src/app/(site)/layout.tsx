import { Suspense } from "react";

import RevealScope from "@/components/animations/RevealScope";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import AnalyticsTracker from "@/components/site/AnalyticsTracker";
import CommandPalette from "@/components/site/CommandPalette";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <span id="top" />
      <Suspense fallback={null}>
        <Navbar />
      </Suspense>
      <main id="main">{children}</main>
      <Footer />
      <Suspense fallback={null}>
        <CommandPalette />
        <AnalyticsTracker />
        <RevealScope />
      </Suspense>
    </>
  );
}
