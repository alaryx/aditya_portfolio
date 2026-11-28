import { db } from "@/lib/db";

/** Option lists for relation pickers in admin forms. Admin pages only (uncached). */
export async function getRelationOptions() {
  const [skills, projects, experiences, categories] = await Promise.all([
    db.skill.findMany({ orderBy: [{ category: { displayOrder: "asc" } }, { displayOrder: "asc" }], select: { id: true, name: true, category: { select: { name: true } } } }),
    db.project.findMany({ orderBy: { displayOrder: "asc" }, select: { id: true, title: true, status: true } }),
    db.experience.findMany({ orderBy: { displayOrder: "asc" }, select: { id: true, role: true, company: true } }),
    db.skillCategory.findMany({ orderBy: { displayOrder: "asc" }, select: { id: true, name: true } }),
  ]);
  return {
    skills: skills.map((s) => ({ value: s.id, label: s.name, group: s.category.name })),
    projects: projects.map((p) => ({ value: p.id, label: p.status === "DRAFT" ? `${p.title} (draft)` : p.title })),
    experiences: experiences.map((e) => ({ value: e.id, label: `${e.role} — ${e.company}` })),
    categories: categories.map((c) => ({ value: c.id, label: c.name })),
  };
}

export async function getDashboardData() {
  const [published, drafts, archived, skills, experiences, newMessages, recentMessages, activity, projectsWithoutMedia, projectsWithoutLinks, profile] =
    await Promise.all([
      db.project.count({ where: { status: "PUBLISHED" } }),
      db.project.count({ where: { status: "DRAFT" } }),
      db.project.count({ where: { status: "ARCHIVED" } }),
      db.skill.count(),
      db.experience.count(),
      db.contactMessage.count({ where: { status: "NEW" } }),
      db.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { id: true, name: true, subject: true, status: true, inquiryType: true, createdAt: true } }),
      db.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { user: { select: { name: true } } } }),
      db.project.findMany({ where: { status: "PUBLISHED", media: { none: {} } }, select: { id: true, title: true } }),
      db.project.findMany({ where: { status: "PUBLISHED", githubUrl: null, liveUrl: null }, select: { id: true, title: true } }),
      db.profile.findUnique({ where: { id: "main" }, select: { resumeAssetId: true, profileImageId: true } }),
    ]);
  return { published, drafts, archived, skills, experiences, newMessages, recentMessages, activity, projectsWithoutMedia, projectsWithoutLinks, profile };
}

/** Which integrations have credentials set — booleans only, never the values. */
export function integrationStatus() {
  return {
    database: Boolean(process.env.DATABASE_URL),
    cloudinary: Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET),
    resend: Boolean(process.env.RESEND_API_KEY && process.env.CONTACT_TO_EMAIL),
    siteUrl: Boolean(process.env.NEXT_PUBLIC_SITE_URL),
  };
}
