import { cacheLife, cacheTag } from "next/cache";

import type { Prisma } from "@/generated/prisma/client";
import { TAGS } from "@/lib/cache-tags";
import { db } from "@/lib/db";
import { settingsInput, type Architecture, type SiteSettings } from "@/lib/validations";

/**
 * Public read layer. Every getter is a `use cache` function tagged by content
 * type, so pages are served from the static shell and refreshed on demand
 * when the admin changes something (see lib/cache-tags.ts).
 *
 * Draft content is filtered here, at the query — never in the UI.
 */

/** Projects visible to the public: published plus archived (shown as archive). */
export const PUBLIC_PROJECT: Prisma.ProjectWhereInput = { status: { in: ["PUBLISHED", "ARCHIVED"] } };

const projectCardSelect = {
  id: true,
  slug: true,
  title: true,
  category: true,
  shortDescription: true,
  featured: true,
  status: true,
  displayOrder: true,
  accentColor: true,
  previewKey: true,
  role: true,
  startDate: true,
  endDate: true,
  createdAt: true,
  updatedAt: true,
  githubUrl: true,
  liveUrl: true,
  skills: {
    select: { skill: { select: { name: true, slug: true } } },
    orderBy: { skill: { displayOrder: "asc" } },
  },
  media: {
    where: { mediaType: { in: ["THUMBNAIL", "HERO"] } },
    orderBy: [{ isFeatured: "desc" }, { displayOrder: "asc" }],
    take: 1,
    select: { altText: true, asset: { select: { secureUrl: true, resourceType: true, width: true, height: true, altText: true } } },
  },
} satisfies Prisma.ProjectSelect;

export type ProjectCardData = Prisma.ProjectGetPayload<{ select: typeof projectCardSelect }>;

/* ------------------------------------------------------------------ */
/* Profile & settings                                                  */
/* ------------------------------------------------------------------ */

export async function getProfile() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.profile);
  return db.profile.findUnique({
    where: { id: "main" },
    include: {
      resumeAsset: { select: { secureUrl: true, bytes: true, createdAt: true } },
      profileImage: { select: { secureUrl: true, altText: true, width: true, height: true } },
    },
  });
}

const DEFAULT_SETTINGS: SiteSettings = {
  seo: {
    siteTitle: "Aditya Kumar Singh — Full-Stack Developer",
    siteDescription: "Portfolio of Aditya Kumar Singh, Computer Science student and Full-Stack Developer.",
    keywords: [],
  },
  footer: { tagline: "Designed with intent. Built with code." },
};

export async function getSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.settings);
  const rows = await db.siteSetting.findMany({ where: { key: { in: ["seo", "footer"] } } });
  const raw = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const parsed = settingsInput.safeParse({ ...DEFAULT_SETTINGS, ...raw });
  return parsed.success ? parsed.data : DEFAULT_SETTINGS;
}

/* ------------------------------------------------------------------ */
/* Projects                                                            */
/* ------------------------------------------------------------------ */

export async function getPublicProjects() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.projects);
  return db.project.findMany({
    where: PUBLIC_PROJECT,
    orderBy: [{ status: "asc" }, { featured: "desc" }, { displayOrder: "asc" }, { createdAt: "desc" }],
    select: projectCardSelect,
  });
}

export async function getFeaturedProjects(limit = 4) {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.projects);
  return db.project.findMany({
    where: { status: "PUBLISHED", featured: true },
    orderBy: [{ displayOrder: "asc" }],
    take: limit,
    select: { ...projectCardSelect, contributions: true, fullDescription: true },
  });
}

export async function getPublicProjectSlugs() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.projects);
  const rows = await db.project.findMany({ where: PUBLIC_PROJECT, select: { slug: true, updatedAt: true } });
  return rows;
}

export async function getProjectBySlug(slug: string) {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.projects);
  const project = await db.project.findFirst({
    where: { slug, ...PUBLIC_PROJECT },
    include: {
      skills: { include: { skill: { select: { id: true, name: true, slug: true, category: { select: { name: true } } } } } },
      media: {
        orderBy: [{ isFeatured: "desc" }, { displayOrder: "asc" }],
        include: { asset: { select: { secureUrl: true, resourceType: true, width: true, height: true, altText: true, format: true } } },
      },
      experiences: {
        where: { experience: { published: true } },
        include: { experience: { select: { slug: true, company: true, role: true } } },
      },
      achievements: { select: { slug: true, title: true, organisation: true, outcome: true } },
    },
  });
  if (!project) return null;

  // Related: other public projects sharing the most technologies, then same category.
  const skillIds = project.skills.map((s) => s.skillId);
  const candidates = await db.project.findMany({
    where: { ...PUBLIC_PROJECT, id: { not: project.id } },
    select: { ...projectCardSelect, skills: { select: { skillId: true, skill: { select: { name: true, slug: true } } } } },
  });
  const related = candidates
    .map((c) => ({
      project: c,
      score: c.skills.filter((s) => skillIds.includes(s.skillId)).length * 2 + (c.category === project.category ? 1 : 0),
    }))
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score || a.project.displayOrder - b.project.displayOrder)
    .slice(0, 3)
    .map((c) => c.project);

  return { ...project, architecture: (project.architecture as Architecture | null) ?? null, related };
}

/* ------------------------------------------------------------------ */
/* Skills                                                              */
/* ------------------------------------------------------------------ */

export async function getSkillCategories() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.skills);
  return db.skillCategory.findMany({
    orderBy: { displayOrder: "asc" },
    include: {
      skills: {
        orderBy: { displayOrder: "asc" },
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          featured: true,
          logoUrl: true,
          projects: { where: { project: PUBLIC_PROJECT }, select: { project: { select: { slug: true, title: true } } } },
          experiences: {
            where: { experience: { published: true } },
            select: { experience: { select: { slug: true, company: true, role: true } } },
          },
          certifications: { select: { certification: { select: { slug: true, title: true } } } },
        },
      },
    },
  });
}

export async function getSkillSlugs() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.skills);
  return db.skill.findMany({ select: { slug: true, updatedAt: true } });
}

export async function getSkillBySlug(slug: string) {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.skills);
  const skill = await db.skill.findUnique({
    where: { slug },
    include: {
      category: true,
      projects: { where: { project: PUBLIC_PROJECT }, select: { project: { select: projectCardSelect } } },
      experiences: {
        where: { experience: { published: true } },
        select: { experience: { select: { slug: true, company: true, role: true, startDate: true, endDate: true, current: true } } },
      },
      certifications: { select: { certification: { select: { slug: true, title: true, issuer: true } } } },
    },
  });
  if (!skill) return null;

  // Related technologies: used in the same public projects or experiences.
  const projectIds = skill.projects.map((p) => p.project.id);
  const experienceSlugs = skill.experiences.map((e) => e.experience.slug);
  const related = await db.skill.findMany({
    where: {
      id: { not: skill.id },
      OR: [
        { projects: { some: { projectId: { in: projectIds } } } },
        { experiences: { some: { experience: { slug: { in: experienceSlugs }, published: true } } } },
      ],
    },
    select: { name: true, slug: true },
    orderBy: { displayOrder: "asc" },
    take: 16,
  });
  return { ...skill, related };
}

/* ------------------------------------------------------------------ */
/* Experience                                                          */
/* ------------------------------------------------------------------ */

const experienceInclude = {
  skills: { select: { skill: { select: { name: true, slug: true } } }, orderBy: { skill: { displayOrder: "asc" } } },
  projects: { where: { project: PUBLIC_PROJECT }, select: { project: { select: projectCardSelect } } },
  mediaAsset: { select: { secureUrl: true, resourceType: true, altText: true, width: true, height: true } },
} satisfies Prisma.ExperienceInclude;

export async function getExperiences() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.experience);
  return db.experience.findMany({
    where: { published: true },
    orderBy: [{ displayOrder: "asc" }, { startDate: "desc" }],
    include: experienceInclude,
  });
}

export async function getExperienceBySlug(slug: string) {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.experience);
  return db.experience.findFirst({ where: { slug, published: true }, include: experienceInclude });
}

export async function getExperienceSlugs() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.experience);
  return db.experience.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } });
}

export type ExperienceData = NonNullable<Awaited<ReturnType<typeof getExperienceBySlug>>>;

/* ------------------------------------------------------------------ */
/* Education, certifications, achievements, leadership                 */
/* ------------------------------------------------------------------ */

export async function getEducation() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.education);
  return db.education.findMany({ orderBy: { displayOrder: "asc" } });
}

export async function getCertifications() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.certifications);
  return db.certification.findMany({
    orderBy: [{ displayOrder: "asc" }, { issueDate: "desc" }],
    include: {
      certificateMedia: { select: { secureUrl: true, resourceType: true, altText: true, width: true, height: true, format: true } },
      skills: { select: { skill: { select: { name: true, slug: true } } } },
    },
  });
}

const achievementInclude = {
  mediaAsset: { select: { secureUrl: true, resourceType: true, altText: true, width: true, height: true } },
  project: { select: { slug: true, title: true, status: true } },
} satisfies Prisma.AchievementInclude;

/** A linked project that is still a draft must not leak onto public pages. */
function hideDraftProject<T extends { project: { status: string } | null }>(row: T): T {
  return row.project && row.project.status === "DRAFT" ? { ...row, project: null } : row;
}

export async function getAchievements() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.achievements);
  const rows = await db.achievement.findMany({ orderBy: { displayOrder: "asc" }, include: achievementInclude });
  return rows.map(hideDraftProject);
}

export async function getAchievementBySlug(slug: string) {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.achievements);
  const row = await db.achievement.findUnique({ where: { slug }, include: achievementInclude });
  return row ? hideDraftProject(row) : null;
}

export async function getLeadership() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.leadership);
  return db.leadership.findMany({ orderBy: { displayOrder: "asc" } });
}
