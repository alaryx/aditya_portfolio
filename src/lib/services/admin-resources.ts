import type { ZodType } from "zod";

import { Prisma } from "@/generated/prisma/client";
import type { ContentTag } from "@/lib/cache-tags";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/http";
import {
  achievementInput,
  certificationInput,
  educationInput,
  experienceInput,
  leadershipInput,
  projectInput,
  skillCategoryInput,
  skillInput,
} from "@/lib/validations";

/**
 * CMS resource registry. Each entry owns its validation schema, the cache
 * tags it affects, and its write logic. Multi-record writes (an entity plus
 * its join rows) always run inside a transaction.
 */

type Tx = Prisma.TransactionClient;

export type ResourceDef = {
  label: string;
  tag: ContentTag;
  schema: ZodType;
  list: () => Promise<unknown[]>;
  get: (id: string) => Promise<unknown | null>;
  create: (data: never) => Promise<{ id: string; summary: string }>;
  update: (id: string, data: never) => Promise<{ id: string; summary: string }>;
  remove: (id: string) => Promise<{ summary: string }>;
  reorder?: (ids: string[]) => Promise<void>;
};

async function setJoin(tx: Tx, kind: "projectSkill" | "experienceSkill" | "experienceProject" | "certificationSkill", ownerKey: string, ownerId: string, otherKey: string, ids: string[]) {
  const unique = Array.from(new Set(ids));
  const delegate = tx[kind] as unknown as {
    deleteMany: (a: { where: Record<string, string> }) => Promise<unknown>;
    createMany: (a: { data: Record<string, string>[] }) => Promise<unknown>;
  };
  await delegate.deleteMany({ where: { [ownerKey]: ownerId } });
  if (unique.length) await delegate.createMany({ data: unique.map((id) => ({ [ownerKey]: ownerId, [otherKey]: id })) });
}

function reorderFor(model: "project" | "skill" | "skillCategory" | "experience" | "education" | "certification" | "achievement" | "leadership") {
  return async (ids: string[]) => {
    const delegate = db[model] as unknown as { update: (a: { where: { id: string }; data: { displayOrder: number } }) => Prisma.PrismaPromise<unknown> };
    await db.$transaction(ids.map((id, i) => delegate.update({ where: { id }, data: { displayOrder: i + 1 } })));
  };
}

/* ------------------------------------------------------------------ */
/* Projects                                                            */
/* ------------------------------------------------------------------ */

type ProjectData = import("zod").infer<typeof projectInput>;

function projectFields(d: ProjectData) {
  const { skillIds: _s, experienceIds: _e, architecture, ...rest } = d;
  void _s;
  void _e;
  return { ...rest, architecture: architecture ?? undefined };
}

const projects: ResourceDef = {
  label: "Project",
  tag: "projects",
  schema: projectInput,
  list: () =>
    db.project.findMany({
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        title: true,
        slug: true,
        category: true,
        status: true,
        featured: true,
        displayOrder: true,
        updatedAt: true,
        _count: { select: { skills: true, media: true } },
      },
    }),
  get: (id) =>
    db.project.findUnique({
      where: { id },
      include: {
        skills: { select: { skillId: true } },
        experiences: { select: { experienceId: true } },
        media: { orderBy: { displayOrder: "asc" }, include: { asset: true } },
      },
    }),
  create: async (d: ProjectData) => {
    const project = await db.$transaction(async (tx) => {
      const p = await tx.project.create({
        data: {
          ...projectFields(d),
          architecture: (d.architecture ?? undefined) as Prisma.InputJsonValue | undefined,
          publishedAt: d.status === "PUBLISHED" ? new Date() : null,
        },
      });
      await setJoin(tx, "projectSkill", "projectId", p.id, "skillId", d.skillIds);
      await setJoin(tx, "experienceProject", "projectId", p.id, "experienceId", d.experienceIds);
      return p;
    });
    return { id: project.id, summary: `Created project “${project.title}”` };
  },
  update: async (id, d: ProjectData) => {
    const project = await db.$transaction(async (tx) => {
      const before = await tx.project.findUnique({ where: { id }, select: { publishedAt: true } });
      if (!before) throw new HttpError(404, "not_found", "Project not found.");
      const p = await tx.project.update({
        where: { id },
        data: {
          ...projectFields(d),
          architecture: d.architecture ? (d.architecture as Prisma.InputJsonValue) : Prisma.DbNull,
          publishedAt: d.status === "PUBLISHED" && !before.publishedAt ? new Date() : undefined,
        },
      });
      await setJoin(tx, "projectSkill", "projectId", id, "skillId", d.skillIds);
      await setJoin(tx, "experienceProject", "projectId", id, "experienceId", d.experienceIds);
      return p;
    });
    return { id: project.id, summary: `Updated project “${project.title}”` };
  },
  remove: async (id) => {
    const p = await db.project.delete({ where: { id } });
    return { summary: `Deleted project “${p.title}”` };
  },
  reorder: reorderFor("project"),
};

/* ------------------------------------------------------------------ */
/* Skills & categories                                                 */
/* ------------------------------------------------------------------ */

type SkillData = import("zod").infer<typeof skillInput>;

const skills: ResourceDef = {
  label: "Skill",
  tag: "skills",
  schema: skillInput,
  list: () =>
    db.skill.findMany({
      orderBy: [{ category: { displayOrder: "asc" } }, { displayOrder: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        featured: true,
        displayOrder: true,
        updatedAt: true,
        category: { select: { id: true, name: true } },
        _count: { select: { projects: true, experiences: true, certifications: true } },
      },
    }),
  get: (id) =>
    db.skill.findUnique({
      where: { id },
      include: { projects: { select: { projectId: true } }, experiences: { select: { experienceId: true } } },
    }),
  create: async (d: SkillData) => {
    const { projectIds, experienceIds, ...fields } = d;
    const skill = await db.$transaction(async (tx) => {
      const s = await tx.skill.create({ data: fields });
      await setJoin(tx, "projectSkill", "skillId", s.id, "projectId", projectIds);
      await setJoin(tx, "experienceSkill", "skillId", s.id, "experienceId", experienceIds);
      return s;
    });
    return { id: skill.id, summary: `Created skill “${skill.name}”` };
  },
  update: async (id, d: SkillData) => {
    const { projectIds, experienceIds, ...fields } = d;
    const skill = await db.$transaction(async (tx) => {
      const s = await tx.skill.update({ where: { id }, data: fields });
      await setJoin(tx, "projectSkill", "skillId", id, "projectId", projectIds);
      await setJoin(tx, "experienceSkill", "skillId", id, "experienceId", experienceIds);
      return s;
    });
    return { id: skill.id, summary: `Updated skill “${skill.name}”` };
  },
  remove: async (id) => {
    const counts = await db.skill.findUnique({
      where: { id },
      select: { name: true, _count: { select: { projects: true, experiences: true, certifications: true } } },
    });
    if (!counts) throw new HttpError(404, "not_found", "Skill not found.");
    const { projects: p, experiences: e, certifications: c } = counts._count;
    if (p + e + c > 0) {
      throw new HttpError(
        409,
        "in_use",
        `“${counts.name}” is linked to ${p} project(s), ${e} experience(s) and ${c} certification(s). Remove those links first.`,
      );
    }
    await db.skill.delete({ where: { id } });
    return { summary: `Deleted skill “${counts.name}”` };
  },
  reorder: reorderFor("skill"),
};

const skillCategories: ResourceDef = {
  label: "Skill category",
  tag: "skills",
  schema: skillCategoryInput,
  list: () => db.skillCategory.findMany({ orderBy: { displayOrder: "asc" }, include: { _count: { select: { skills: true } } } }),
  get: (id) => db.skillCategory.findUnique({ where: { id } }),
  create: async (d: import("zod").infer<typeof skillCategoryInput>) => {
    const c = await db.skillCategory.create({ data: d });
    return { id: c.id, summary: `Created category “${c.name}”` };
  },
  update: async (id, d: import("zod").infer<typeof skillCategoryInput>) => {
    const c = await db.skillCategory.update({ where: { id }, data: d });
    return { id: c.id, summary: `Updated category “${c.name}”` };
  },
  remove: async (id) => {
    const c = await db.skillCategory.findUnique({ where: { id }, include: { _count: { select: { skills: true } } } });
    if (!c) throw new HttpError(404, "not_found", "Category not found.");
    if (c._count.skills > 0) throw new HttpError(409, "in_use", `“${c.name}” still contains ${c._count.skills} skill(s). Move or delete them first.`);
    await db.skillCategory.delete({ where: { id } });
    return { summary: `Deleted category “${c.name}”` };
  },
  reorder: reorderFor("skillCategory"),
};

/* ------------------------------------------------------------------ */
/* Experience                                                          */
/* ------------------------------------------------------------------ */

type ExperienceData = import("zod").infer<typeof experienceInput>;

function experienceFields(d: ExperienceData) {
  const { skillIds: _s, projectIds: _p, highlights, userRoles, ...rest } = d;
  void _s;
  void _p;
  return { ...rest, highlights: highlights as Prisma.InputJsonValue, userRoles: userRoles as Prisma.InputJsonValue };
}

const experience: ResourceDef = {
  label: "Experience",
  tag: "experience",
  schema: experienceInput,
  list: () =>
    db.experience.findMany({
      orderBy: [{ displayOrder: "asc" }, { startDate: "desc" }],
      select: { id: true, company: true, role: true, slug: true, startDate: true, endDate: true, current: true, published: true, displayOrder: true, updatedAt: true },
    }),
  get: (id) =>
    db.experience.findUnique({ where: { id }, include: { skills: { select: { skillId: true } }, projects: { select: { projectId: true } } } }),
  create: async (d: ExperienceData) => {
    const e = await db.$transaction(async (tx) => {
      const row = await tx.experience.create({ data: experienceFields(d) });
      await setJoin(tx, "experienceSkill", "experienceId", row.id, "skillId", d.skillIds);
      await setJoin(tx, "experienceProject", "experienceId", row.id, "projectId", d.projectIds);
      return row;
    });
    return { id: e.id, summary: `Created experience “${e.role} — ${e.company}”` };
  },
  update: async (id, d: ExperienceData) => {
    const e = await db.$transaction(async (tx) => {
      const row = await tx.experience.update({ where: { id }, data: experienceFields(d) });
      await setJoin(tx, "experienceSkill", "experienceId", id, "skillId", d.skillIds);
      await setJoin(tx, "experienceProject", "experienceId", id, "projectId", d.projectIds);
      return row;
    });
    return { id: e.id, summary: `Updated experience “${e.role} — ${e.company}”` };
  },
  remove: async (id) => {
    const e = await db.experience.delete({ where: { id } });
    return { summary: `Deleted experience “${e.role} — ${e.company}”` };
  },
  reorder: reorderFor("experience"),
};

/* ------------------------------------------------------------------ */
/* Simple resources                                                    */
/* ------------------------------------------------------------------ */

const education: ResourceDef = {
  label: "Education",
  tag: "education",
  schema: educationInput,
  list: () => db.education.findMany({ orderBy: { displayOrder: "asc" } }),
  get: (id) => db.education.findUnique({ where: { id } }),
  create: async (d: import("zod").infer<typeof educationInput>) => {
    const r = await db.education.create({ data: d });
    return { id: r.id, summary: `Added ${r.qualification} — ${r.institution}` };
  },
  update: async (id, d: import("zod").infer<typeof educationInput>) => {
    const r = await db.education.update({ where: { id }, data: d });
    return { id: r.id, summary: `Updated ${r.qualification} — ${r.institution}` };
  },
  remove: async (id) => {
    const r = await db.education.delete({ where: { id } });
    return { summary: `Deleted ${r.qualification} — ${r.institution}` };
  },
  reorder: reorderFor("education"),
};

type CertData = import("zod").infer<typeof certificationInput>;
const certifications: ResourceDef = {
  label: "Certification",
  tag: "certifications",
  schema: certificationInput,
  list: () =>
    db.certification.findMany({
      orderBy: { displayOrder: "asc" },
      select: { id: true, title: true, slug: true, issuer: true, issueDate: true, displayOrder: true, updatedAt: true, certificateMediaId: true },
    }),
  get: (id) => db.certification.findUnique({ where: { id }, include: { skills: { select: { skillId: true } }, certificateMedia: true } }),
  create: async (d: CertData) => {
    const { skillIds, ...fields } = d;
    const r = await db.$transaction(async (tx) => {
      const c = await tx.certification.create({ data: fields });
      await setJoin(tx, "certificationSkill", "certificationId", c.id, "skillId", skillIds);
      return c;
    });
    return { id: r.id, summary: `Added certification “${r.title}”` };
  },
  update: async (id, d: CertData) => {
    const { skillIds, ...fields } = d;
    const r = await db.$transaction(async (tx) => {
      const c = await tx.certification.update({ where: { id }, data: fields });
      await setJoin(tx, "certificationSkill", "certificationId", id, "skillId", skillIds);
      return c;
    });
    return { id: r.id, summary: `Updated certification “${r.title}”` };
  },
  remove: async (id) => {
    const r = await db.certification.delete({ where: { id } });
    return { summary: `Deleted certification “${r.title}”` };
  },
  reorder: reorderFor("certification"),
};

const achievements: ResourceDef = {
  label: "Achievement",
  tag: "achievements",
  schema: achievementInput,
  list: () =>
    db.achievement.findMany({
      orderBy: { displayOrder: "asc" },
      select: { id: true, title: true, slug: true, organisation: true, outcome: true, featured: true, displayOrder: true, updatedAt: true },
    }),
  get: (id) => db.achievement.findUnique({ where: { id }, include: { mediaAsset: true } }),
  create: async (d: import("zod").infer<typeof achievementInput>) => {
    const r = await db.achievement.create({ data: d });
    return { id: r.id, summary: `Added achievement “${r.title}”` };
  },
  update: async (id, d: import("zod").infer<typeof achievementInput>) => {
    const r = await db.achievement.update({ where: { id }, data: d });
    return { id: r.id, summary: `Updated achievement “${r.title}”` };
  },
  remove: async (id) => {
    const r = await db.achievement.delete({ where: { id } });
    return { summary: `Deleted achievement “${r.title}”` };
  },
  reorder: reorderFor("achievement"),
};

const leadership: ResourceDef = {
  label: "Leadership role",
  tag: "leadership",
  schema: leadershipInput,
  list: () => db.leadership.findMany({ orderBy: { displayOrder: "asc" } }),
  get: (id) => db.leadership.findUnique({ where: { id } }),
  create: async (d: import("zod").infer<typeof leadershipInput>) => {
    const r = await db.leadership.create({ data: d });
    return { id: r.id, summary: `Added ${r.role} — ${r.organisation}` };
  },
  update: async (id, d: import("zod").infer<typeof leadershipInput>) => {
    const r = await db.leadership.update({ where: { id }, data: d });
    return { id: r.id, summary: `Updated ${r.role} — ${r.organisation}` };
  },
  remove: async (id) => {
    const r = await db.leadership.delete({ where: { id } });
    return { summary: `Deleted ${r.role} — ${r.organisation}` };
  },
  reorder: reorderFor("leadership"),
};

export const RESOURCES = {
  projects,
  skills,
  "skill-categories": skillCategories,
  experience,
  education,
  certifications,
  achievements,
  leadership,
} satisfies Record<string, ResourceDef>;

export type ResourceKey = keyof typeof RESOURCES;

export function getResource(key: string): ResourceDef {
  if (!(key in RESOURCES)) throw new HttpError(404, "unknown_resource", "Unknown resource.");
  return RESOURCES[key as ResourceKey];
}
