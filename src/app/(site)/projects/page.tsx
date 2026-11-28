import type { Metadata } from "next";
import { Suspense } from "react";

import ProjectExplorer from "@/components/projects/ProjectExplorer";
import ContactCta from "@/components/site/ContactCta";
import PageHeader from "@/components/ui/PageHeader";
import { getPublicProjects } from "@/lib/services/public";

export const metadata: Metadata = {
  title: "Projects",
  description: "Case studies across accessibility, commerce, events and full-stack platforms — with architecture, implementation and stack.",
  alternates: { canonical: "/projects" },
};

export default async function ProjectsPage() {
  const projects = await getPublicProjects();
  return (
    <>
      <PageHeader
        index="03"
        label="Projects"
        title={
          <>
            Selected work, <span className="text-accent">shipped</span> as products.
          </>
        }
        intro="Search, filter by category or technology, and open any project for its full case study."
      />
      <section className="pb-24">
        <div className="site-container">
          {/* The explorer reads URL filters, so it renders behind a boundary; the fallback lists every project. */}
          <Suspense fallback={<ProjectListFallback count={projects.length} />}>
            <ProjectExplorer projects={projects} />
          </Suspense>
        </div>
      </section>
      <ContactCta />
    </>
  );
}

function ProjectListFallback({ count }: { count: number }) {
  return <p className="font-mono text-xs text-subtle">Loading {count} projects…</p>;
}
