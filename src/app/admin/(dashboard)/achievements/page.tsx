import type { Metadata } from "next";

import AdminPage from "@/components/admin/AdminPage";
import ResourceManager from "@/components/admin/ResourceManager";
import { requireAdmin } from "@/lib/auth/session";
import { getRelationOptions } from "@/lib/services/admin-data";
import { RESOURCES } from "@/lib/services/admin-resources";

/** Private, per-request dashboard page: navigations may block on the session check. */
export const instant = false;

export const metadata: Metadata = { title: "Achievements" };

export default async function Page() {
  await requireAdmin();
  const [rows, options] = await Promise.all([RESOURCES["achievements"].list(), getRelationOptions()]);
  return (
    <AdminPage title="Achievements" description="Hackathons and other recognition.">
      <ResourceManager resource="achievements" rows={rows as never} options={options} />
    </AdminPage>
  );
}
