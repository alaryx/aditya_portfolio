import type { Metadata } from "next";

import AdminPage from "@/components/admin/AdminPage";
import ResourceManager from "@/components/admin/ResourceManager";
import { requireAdmin } from "@/lib/auth/session";
import { getRelationOptions } from "@/lib/services/admin-data";
import { RESOURCES } from "@/lib/services/admin-resources";

/** Private, per-request dashboard page: navigations may block on the session check. */
export const instant = false;

export const metadata: Metadata = { title: "Skills" };

export default async function Page() {
  await requireAdmin();
  const [skills, categories, options] = await Promise.all([RESOURCES.skills.list(), RESOURCES["skill-categories"].list(), getRelationOptions()]);
  return (
    <AdminPage title="Skills" description="Technologies, their categories, and where each one is used.">
      <div className="space-y-14">
        <section aria-label="Skills">
          <ResourceManager resource="skills" rows={skills as never} options={options} />
        </section>
        <section aria-labelledby="cat-h">
          <h2 id="cat-h" className="mb-4 text-lg font-semibold">
            Categories
          </h2>
          <ResourceManager resource="skill-categories" rows={categories as never} options={options} />
        </section>
      </div>
    </AdminPage>
  );
}
