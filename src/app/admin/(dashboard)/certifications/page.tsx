import type { Metadata } from "next";

import AdminPage from "@/components/admin/AdminPage";
import ResourceManager from "@/components/admin/ResourceManager";
import { requireAdmin } from "@/lib/auth/session";
import { getRelationOptions } from "@/lib/services/admin-data";
import { RESOURCES } from "@/lib/services/admin-resources";

/** Private, per-request dashboard page: navigations may block on the session check. */
export const instant = false;

export const metadata: Metadata = { title: "Certifications" };

export default async function Page() {
  await requireAdmin();
  const [rows, options] = await Promise.all([RESOURCES["certifications"].list(), getRelationOptions()]);
  return (
    <AdminPage title="Certifications" description="Certificates, issuers and optional certificate files.">
      <ResourceManager resource="certifications" rows={rows as never} options={options} />
    </AdminPage>
  );
}
