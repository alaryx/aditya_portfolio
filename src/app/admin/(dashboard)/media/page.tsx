import type { Metadata } from "next";

import AdminPage from "@/components/admin/AdminPage";
import MediaLibrary from "@/components/admin/MediaLibrary";
import { requireAdmin } from "@/lib/auth/session";
import { integrationStatus } from "@/lib/services/admin-data";

/** Private, per-request dashboard page: navigations may block on the session check. */
export const instant = false;

export const metadata: Metadata = { title: "Media library" };

export default async function MediaPage() {
  await requireAdmin();
  return (
    <AdminPage title="Media library" description="Every file stored in Cloudinary. Files that are in use cannot be deleted until they are removed from that content.">
      <MediaLibrary cloudinaryReady={integrationStatus().cloudinary} />
    </AdminPage>
  );
}
