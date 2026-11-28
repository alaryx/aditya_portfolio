import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";

import AdminFrame from "@/components/admin/AdminFrame";
import { FeedbackProvider } from "@/components/admin/Feedback";
import { requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/db";

/**
 * The dashboard is private and authenticated per request, so navigations into
 * it are allowed to block on the session check (there is no public shell to
 * prefetch). It still streams behind the boundaries below.
 */
export const instant = false;

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · Admin" },
  robots: { index: false, follow: false },
};

/** Reads the session at request time, so the whole dashboard renders behind a boundary. */
async function Guarded({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const newMessages = await db.contactMessage.count({ where: { status: "NEW" } });
  return (
    <FeedbackProvider>
      <AdminFrame user={{ name: user.name, email: user.email }} newMessages={newMessages}>
        {children}
      </AdminFrame>
    </FeedbackProvider>
  );
}

export default function DashboardLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center text-sm text-muted">
          <span className="flex items-center gap-2">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Loading dashboard…
          </span>
        </div>
      }
    >
      <Guarded>{children}</Guarded>
    </Suspense>
  );
}
