import { db } from "@/lib/db";
import { PUBLIC_PROJECT } from "@/lib/services/public";

export type SearchResult = {
  type: "Project" | "Technology" | "Experience" | "Certification";
  title: string;
  subtitle: string;
  href: string;
};

/** Case-insensitive search across published content only. */
export async function searchContent(raw: string, limitPerType = 5): Promise<SearchResult[]> {
  const q = raw.trim().slice(0, 80);
  if (q.length < 2) return [];
  const contains = { contains: q, mode: "insensitive" as const };

  const [projects, skills, experiences, certifications] = await Promise.all([
    db.project.findMany({
      where: {
        ...PUBLIC_PROJECT,
        OR: [
          { title: contains },
          { shortDescription: contains },
          { category: contains },
          { skills: { some: { skill: { name: contains } } } },
        ],
      },
      orderBy: [{ featured: "desc" }, { displayOrder: "asc" }],
      take: limitPerType,
      select: { slug: true, title: true, category: true },
    }),
    db.skill.findMany({
      where: { OR: [{ name: contains }, { description: contains }] },
      orderBy: { displayOrder: "asc" },
      take: limitPerType,
      select: { slug: true, name: true, category: { select: { name: true } } },
    }),
    db.experience.findMany({
      where: { published: true, OR: [{ company: contains }, { role: contains }, { summary: contains }] },
      take: limitPerType,
      select: { slug: true, role: true, company: true },
    }),
    db.certification.findMany({
      where: { OR: [{ title: contains }, { issuer: contains }] },
      take: limitPerType,
      select: { slug: true, title: true, issuer: true },
    }),
  ]);

  return [
    ...projects.map((p) => ({ type: "Project" as const, title: p.title, subtitle: p.category, href: `/projects/${p.slug}` })),
    ...skills.map((s) => ({ type: "Technology" as const, title: s.name, subtitle: s.category.name, href: `/skills/${s.slug}` })),
    ...experiences.map((e) => ({ type: "Experience" as const, title: e.role, subtitle: e.company, href: `/experience/${e.slug}` })),
    ...certifications.map((c) => ({ type: "Certification" as const, title: c.title, subtitle: c.issuer, href: `/certifications#${c.slug}` })),
  ];
}
