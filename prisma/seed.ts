/**
 * Idempotent seed. Safe to run repeatedly:
 *  - records are matched by stable slugs (or natural keys) and upserted;
 *  - by default existing records are left untouched so admin edits survive;
 *  - set SEED_OVERWRITE=1 to reset seeded content back to these values.
 *
 * No admin user is created here — use `npm run admin:create`.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient, type Prisma } from "../src/generated/prisma/client";
import * as data from "./seed-data";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const overwrite = process.env.SEED_OVERWRITE === "1";

const toDate = (v: string | null | undefined) =>
  v ? new Date(v.length === 7 ? `${v}-01T00:00:00Z` : `${v}T00:00:00Z`) : null;

async function main() {
  const counts: Record<string, number> = {};
  const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);

  /* Profile + settings */
  await db.profile.upsert({
    where: { id: "main" },
    create: { id: "main", ...data.profile },
    update: overwrite ? data.profile : {},
  });
  for (const [key, value] of Object.entries(data.settings)) {
    await db.siteSetting.upsert({
      where: { key },
      create: { key, value: value as Prisma.InputJsonValue },
      update: overwrite ? { value: value as Prisma.InputJsonValue } : {},
    });
  }

  /* Skill categories + skills */
  const categoryIds = new Map<string, string>();
  for (const [i, c] of data.skillCategories.entries()) {
    const row = await db.skillCategory.upsert({
      where: { slug: c.slug },
      create: { ...c, displayOrder: i + 1 },
      update: overwrite ? { ...c, displayOrder: i + 1 } : {},
    });
    categoryIds.set(c.slug, row.id);
    bump("skillCategories");
  }

  const skillIds = new Map<string, string>();
  for (const [i, s] of data.skills.entries()) {
    const fields = {
      name: s.name,
      description: s.description,
      officialUrl: s.officialUrl ?? null,
      featured: s.featured ?? false,
      displayOrder: i + 1,
      categoryId: categoryIds.get(s.category)!,
    };
    const row = await db.skill.upsert({ where: { slug: s.slug }, create: { slug: s.slug, ...fields }, update: overwrite ? fields : {} });
    skillIds.set(s.slug, row.id);
    bump("skills");
  }
  const skillRefs = (slugs: string[]) =>
    slugs.map((slug) => {
      const id = skillIds.get(slug);
      if (!id) throw new Error(`Seed references unknown skill "${slug}"`);
      return id;
    });

  /* Projects (+ skills) — relations written in the same transaction as the project */
  const projectIds = new Map<string, string>();
  for (const p of data.projects) {
    const fields = {
      title: p.title,
      category: p.category,
      shortDescription: p.shortDescription,
      fullDescription: p.fullDescription,
      problemStatement: p.problemStatement ?? null,
      proposedSolution: p.proposedSolution ?? null,
      architecture: (p.architecture ?? undefined) as Prisma.InputJsonValue | undefined,
      keyFeatures: p.keyFeatures ?? [],
      contributions: p.contributions,
      csConcepts: p.csConcepts ?? [],
      role: p.role ?? null,
      startDate: toDate(p.startDate),
      endDate: toDate(p.endDate),
      featured: p.featured ?? false,
      status: p.status,
      publishedAt: p.status === "PUBLISHED" ? new Date() : null,
      displayOrder: p.displayOrder,
      accentColor: p.accentColor ?? null,
      previewKey: p.previewKey ?? null,
    };
    const existing = await db.project.findUnique({ where: { slug: p.slug }, select: { id: true } });
    if (existing && !overwrite) {
      projectIds.set(p.slug, existing.id);
      continue;
    }
    const row = await db.$transaction(async (tx) => {
      const project = existing
        ? await tx.project.update({ where: { id: existing.id }, data: { ...fields, publishedAt: undefined } })
        : await tx.project.create({ data: { slug: p.slug, ...fields } });
      await tx.projectSkill.deleteMany({ where: { projectId: project.id } });
      await tx.projectSkill.createMany({ data: skillRefs(p.skills).map((skillId) => ({ projectId: project.id, skillId })) });
      return project;
    });
    projectIds.set(p.slug, row.id);
    bump("projects");
  }

  /* Experience (+ skills, projects) */
  for (const e of data.experiences) {
    const { skills, projects, slug, startDate, endDate, ...rest } = e;
    const fields = { ...rest, startDate: toDate(startDate)!, endDate: toDate(endDate) };
    const existing = await db.experience.findUnique({ where: { slug }, select: { id: true } });
    if (existing && !overwrite) continue;
    await db.$transaction(async (tx) => {
      const exp = existing
        ? await tx.experience.update({ where: { id: existing.id }, data: fields })
        : await tx.experience.create({ data: { slug, ...fields } });
      await tx.experienceSkill.deleteMany({ where: { experienceId: exp.id } });
      await tx.experienceSkill.createMany({ data: skillRefs(skills).map((skillId) => ({ experienceId: exp.id, skillId })) });
      await tx.experienceProject.deleteMany({ where: { experienceId: exp.id } });
      await tx.experienceProject.createMany({
        data: projects.map((ps) => ({ experienceId: exp.id, projectId: projectIds.get(ps)! })),
      });
    });
    bump("experiences");
  }

  /* Education — natural key: institution + qualification */
  for (const ed of data.education) {
    const { key: _key, startDate, endDate, ...rest } = ed;
    void _key;
    const fields = { ...rest, startDate: toDate(startDate), endDate: toDate(endDate) };
    const existing = await db.education.findFirst({ where: { institution: ed.institution, qualification: ed.qualification } });
    if (existing) {
      if (overwrite) await db.education.update({ where: { id: existing.id }, data: fields });
      continue;
    }
    await db.education.create({ data: fields });
    bump("education");
  }

  /* Certifications (+ skills) */
  for (const c of data.certifications) {
    const { skills, issueDate, slug, ...rest } = c;
    const fields = { ...rest, issueDate: toDate(issueDate) };
    const existing = await db.certification.findUnique({ where: { slug }, select: { id: true } });
    if (existing && !overwrite) continue;
    await db.$transaction(async (tx) => {
      const cert = existing
        ? await tx.certification.update({ where: { id: existing.id }, data: fields })
        : await tx.certification.create({ data: { slug, ...fields } });
      await tx.certificationSkill.deleteMany({ where: { certificationId: cert.id } });
      await tx.certificationSkill.createMany({ data: skillRefs(skills).map((skillId) => ({ certificationId: cert.id, skillId })) });
    });
    bump("certifications");
  }

  /* Achievements */
  for (const a of data.achievements) {
    const { project, date, slug, ...rest } = a;
    const fields = { ...rest, date: toDate(date), projectId: project ? (projectIds.get(project) ?? null) : null };
    await db.achievement.upsert({ where: { slug }, create: { slug, ...fields }, update: overwrite ? fields : {} });
    bump("achievements");
  }

  /* Leadership */
  for (const l of data.leadership) {
    const { slug, startDate, endDate, ...rest } = l;
    const fields = { ...rest, startDate: toDate(startDate), endDate: toDate(endDate) };
    await db.leadership.upsert({ where: { slug }, create: { slug, ...fields }, update: overwrite ? fields : {} });
    bump("leadership");
  }

  console.log(`Seed complete${overwrite ? " (overwrite mode)" : ""}.`, counts);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
