import type { MetadataRoute } from "next";

import { siteUrl } from "@/lib/format";
import { getAchievements, getExperienceSlugs, getPublicProjectSlugs, getSkillSlugs } from "@/lib/services/public";

/** Published content only; drafts and admin routes are never listed. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projects, experiences, skills, achievements] = await Promise.all([
    getPublicProjectSlugs(),
    getExperienceSlugs(),
    getSkillSlugs(),
    getAchievements(),
  ]);

  const staticPages = ["/", "/about", "/projects", "/experience", "/skills", "/achievements", "/education", "/certifications", "/resume", "/contact"].map(
    (path) => ({ url: siteUrl(path), changeFrequency: "monthly" as const, priority: path === "/" ? 1 : path === "/projects" ? 0.9 : 0.7 }),
  );

  return [
    ...staticPages,
    ...projects.map((p) => ({ url: siteUrl(`/projects/${p.slug}`), lastModified: p.updatedAt, priority: 0.8 })),
    ...experiences.map((e) => ({ url: siteUrl(`/experience/${e.slug}`), lastModified: e.updatedAt, priority: 0.7 })),
    ...skills.map((s) => ({ url: siteUrl(`/skills/${s.slug}`), lastModified: s.updatedAt, priority: 0.4 })),
    ...achievements.map((a) => ({ url: siteUrl(`/achievements/${a.slug}`), lastModified: a.updatedAt, priority: 0.5 })),
  ];
}
