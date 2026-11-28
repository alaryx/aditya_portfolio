import type { Metadata } from "next";

import AdminPage from "@/components/admin/AdminPage";
import ProjectEditor from "@/components/admin/ProjectEditor";
import { requireAdmin } from "@/lib/auth/session";
import { getRelationOptions } from "@/lib/services/admin-data";

import { EMPTY_PROJECT } from "../project-form";

/** Private, per-request dashboard page: navigations may block on the session check. */
export const instant = false;

export const metadata: Metadata = { title: "New project" };

export default async function NewProjectPage() {
  await requireAdmin();
  const options = await getRelationOptions();
  return (
    <AdminPage title="New project" description="Starts as a private draft. Media can be added after the first save.">
      <ProjectEditor projectId={null} initial={EMPTY_PROJECT} options={options} media={[]} />
    </AdminPage>
  );
}
