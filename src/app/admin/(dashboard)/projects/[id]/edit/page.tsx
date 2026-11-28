import type { Metadata } from "next";
import { notFound } from "next/navigation";

import AdminPage from "@/components/admin/AdminPage";
import ProjectEditor from "@/components/admin/ProjectEditor";
import { requireAdmin } from "@/lib/auth/session";
import { getRelationOptions } from "@/lib/services/admin-data";
import { RESOURCES } from "@/lib/services/admin-resources";

import { projectMedia, projectToForm } from "../../project-form";

/** Private, per-request dashboard page: navigations may block on the session check. */
export const instant = false;

export const metadata: Metadata = { title: "Edit project" };

export default async function EditProjectPage({ params }: PageProps<"/admin/projects/[id]/edit">) {
  await requireAdmin();
  const { id } = await params;
  const [project, options] = await Promise.all([RESOURCES.projects.get(id), getRelationOptions()]);
  if (!project) notFound();
  const p = project as Parameters<typeof projectToForm>[0];
  return (
    <AdminPage title={String(p.title)} description={`/projects/${String(p.slug)}`}>
      <ProjectEditor key={id} projectId={id} initial={projectToForm(p)} options={options} media={projectMedia(p)} />
    </AdminPage>
  );
}
