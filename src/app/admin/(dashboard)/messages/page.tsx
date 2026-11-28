import type { Metadata } from "next";
import { Suspense } from "react";

import AdminPage from "@/components/admin/AdminPage";
import MessagesInbox from "@/components/admin/MessagesInbox";
import { requireAdmin } from "@/lib/auth/session";
import { integrationStatus } from "@/lib/services/admin-data";

/** Private, per-request dashboard page: navigations may block on the session check. */
export const instant = false;

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage() {
  await requireAdmin();
  const { resend } = integrationStatus();
  return (
    <AdminPage
      title="Messages"
      description={
        resend
          ? "Contact-form submissions. Email notifications are on."
          : "Contact-form submissions. Email notifications are off (Resend not configured), and everything is still stored here."
      }
    >
      <Suspense fallback={null}>
        <MessagesInbox />
      </Suspense>
    </AdminPage>
  );
}
