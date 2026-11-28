import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";

import AdminPage from "@/components/admin/AdminPage";
import ProjectsTable from "@/components/admin/ProjectsTable";
import { requireAdmin } from "@/lib/auth/session";
import { RESOURCES } from "@/lib/services/admin-resources";

/** Private, per-request dashboard page: navigations may block on the session check. */
export const instant = false;

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsAdminPage() {
  await requireAdmin();
  const rows = await RESOURCES.projects.list();
  return (
    <AdminPage
      title="Projects"
      description="Drafts are private. Published and archived projects appear on the site, ordered as below."
      actions={
        <Link href="/admin/projects/new" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3.5 text-sm font-semibold text-white hover:bg-accent-hover">
          <Plus className="size-4" aria-hidden="true" /> New project
        </Link>
      }
    >
      <ProjectsTable rows={rows as never} />
    </AdminPage>
  );
}
