import type { Metadata } from "next";

import SkillsExplorer from "@/components/skills/SkillsExplorer";
import ContactCta from "@/components/site/ContactCta";
import PageHeader from "@/components/ui/PageHeader";
import { getSkillCategories } from "@/lib/services/public";

export const metadata: Metadata = {
  title: "Skills",
  description: "Languages, frameworks, databases and tools — each linked to the projects and roles where it was used.",
  alternates: { canonical: "/skills" },
};

export default async function SkillsPage() {
  const categories = await getSkillCategories();
  const total = categories.reduce((n, c) => n + c.skills.length, 0);
  return (
    <>
      <PageHeader
        index="04"
        label="Skills"
        title="A connected toolkit, not a checklist."
        intro={`${total} technologies across ${categories.length} areas — no proficiency bars, just where each one actually shows up in my work.`}
      />
      <section className="pb-24">
        <div className="site-container">
          <SkillsExplorer categories={categories} />
        </div>
      </section>
      <ContactCta />
    </>
  );
}
