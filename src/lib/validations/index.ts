import { z } from "zod";

import { SLUG_PATTERN } from "@/lib/slug";

/* ------------------------------------------------------------------ */
/* Primitives                                                          */
/* ------------------------------------------------------------------ */

const trimmed = (max: number) => z.string().trim().max(max);
const required = (max: number, label = "This field") => z.string().trim().min(1, `${label} is required.`).max(max);

/** Empty string → null; otherwise must be an http(s) URL. */
export const optionalUrl = z
  .union([z.literal(""), z.null(), z.string().trim().url("Must be a valid URL.").max(500)])
  .optional()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || /^https?:\/\//.test(v), "Must start with http:// or https://.");

/** Empty → null. Accepts YYYY-MM-DD or YYYY-MM (first of month), stored as UTC midnight. */
export const optionalDate = z
  .union([z.literal(""), z.null(), z.string().regex(/^\d{4}-\d{2}(-\d{2})?$/, "Use YYYY-MM or YYYY-MM-DD.")])
  .optional()
  .transform((v) => (v ? new Date(v.length === 7 ? `${v}-01T00:00:00Z` : `${v}T00:00:00Z`) : null));

export const requiredDate = z
  .string()
  .regex(/^\d{4}-\d{2}(-\d{2})?$/, "Use YYYY-MM or YYYY-MM-DD.")
  .transform((v) => new Date(v.length === 7 ? `${v}-01T00:00:00Z` : `${v}T00:00:00Z`));

const optionalText = (max: number) =>
  z
    .union([z.string(), z.null()])
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : null))
    .refine((v) => v === null || v.length <= max, `Must be at most ${max} characters.`);

export const stringList = (maxItems = 30, maxLen = 400) =>
  z
    .array(z.string().trim().max(maxLen))
    .max(maxItems)
    .default([])
    .transform((items) => items.filter(Boolean));

export const slugSchema = z.string().trim().min(1, "Slug is required.").max(80).regex(SLUG_PATTERN, "Use lowercase letters, numbers and hyphens.");
const idList = z.array(z.string().min(1).max(40)).max(100).default([]);
const order = z.coerce.number().int().min(0).max(10000).default(0);
const hexColor = z
  .union([z.literal(""), z.null(), z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #4F7DFF.")])
  .optional()
  .transform((v) => v || null);

/* ------------------------------------------------------------------ */
/* Architecture diagram                                                */
/* ------------------------------------------------------------------ */

export const ARCHITECTURE_KINDS = ["client", "server", "service", "data", "external"] as const;

export const architectureSchema = z
  .object({
    nodes: z
      .array(
        z.object({
          id: z.string().trim().min(1).max(40),
          label: z.string().trim().min(1).max(60),
          kind: z.enum(ARCHITECTURE_KINDS),
          detail: z.string().trim().max(200).optional(),
        }),
      )
      .min(1)
      .max(16),
    edges: z
      .array(z.object({ from: z.string().min(1), to: z.string().min(1), label: z.string().trim().max(80).optional() }))
      .max(30)
      .default([]),
  })
  .refine((a) => new Set(a.nodes.map((n) => n.id)).size === a.nodes.length, "Node ids must be unique.")
  .refine((a) => {
    const ids = new Set(a.nodes.map((n) => n.id));
    return a.edges.every((e) => ids.has(e.from) && ids.has(e.to));
  }, "Every edge must connect existing node ids.");

export type Architecture = z.infer<typeof architectureSchema>;

/* ------------------------------------------------------------------ */
/* Entities                                                            */
/* ------------------------------------------------------------------ */

export const projectInput = z.object({
  title: required(120, "Title"),
  slug: slugSchema,
  category: required(120, "Category"),
  shortDescription: required(300, "Short description"),
  fullDescription: required(5000, "Overview"),
  problemStatement: optionalText(3000),
  proposedSolution: optionalText(3000),
  architecture: architectureSchema.nullable().optional().default(null),
  keyFeatures: stringList(),
  contributions: stringList(),
  technicalChallenges: stringList(),
  engineeringDecisions: stringList(),
  learnings: stringList(),
  csConcepts: stringList(20, 120),
  role: optionalText(200),
  startDate: optionalDate,
  endDate: optionalDate,
  githubUrl: optionalUrl,
  liveUrl: optionalUrl,
  featured: z.boolean().default(false),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  displayOrder: order,
  accentColor: hexColor,
  previewKey: optionalText(40),
  seoTitle: optionalText(70),
  seoDescription: optionalText(170),
  skillIds: idList,
  experienceIds: idList,
});
export type ProjectInput = z.infer<typeof projectInput>;

export const projectMediaInput = z.object({
  items: z
    .array(
      z.object({
        assetId: z.string().min(1),
        mediaType: z.enum(["THUMBNAIL", "HERO", "GALLERY"]).default("GALLERY"),
        altText: optionalText(200),
        caption: optionalText(300),
        isFeatured: z.boolean().default(false),
      }),
    )
    .max(40),
});

export const skillCategoryInput = z.object({
  name: required(80, "Name"),
  slug: slugSchema,
  description: optionalText(300),
  displayOrder: order,
});

export const skillInput = z.object({
  name: required(80, "Name"),
  slug: slugSchema,
  categoryId: z.string().min(1, "Category is required."),
  description: optionalText(1000),
  officialUrl: optionalUrl,
  logoUrl: optionalUrl,
  featured: z.boolean().default(false),
  displayOrder: order,
  projectIds: idList,
  experienceIds: idList,
});

const titleDetail = z.object({ title: z.string().trim().min(1).max(80), detail: z.string().trim().min(1).max(300) });
const nameScope = z.object({ name: z.string().trim().min(1).max(60), scope: z.string().trim().min(1).max(200) });

export const experienceInput = z
  .object({
    company: required(160, "Company"),
    role: required(120, "Role"),
    slug: slugSchema,
    employmentType: z.enum(["INTERNSHIP", "FULL_TIME", "PART_TIME", "CONTRACT", "FREELANCE"]).default("INTERNSHIP"),
    location: optionalText(160),
    summary: required(600, "Summary"),
    description: required(5000, "Description"),
    startDate: requiredDate,
    endDate: optionalDate,
    current: z.boolean().default(false),
    responsibilities: stringList(),
    achievements: stringList(),
    lifecycle: stringList(12, 40),
    highlights: z.array(titleDetail).max(12).default([]),
    userRoles: z.array(nameScope).max(8).default([]),
    mentor: optionalText(120),
    featured: z.boolean().default(false),
    published: z.boolean().default(false),
    displayOrder: order,
    skillIds: idList,
    projectIds: idList,
  })
  .refine((e) => !e.endDate || e.endDate >= e.startDate, { message: "End date must be after the start date.", path: ["endDate"] });

export const educationInput = z.object({
  institution: required(160, "Institution"),
  qualification: required(160, "Qualification"),
  fieldOfStudy: optionalText(160),
  location: optionalText(160),
  startDate: optionalDate,
  endDate: optionalDate,
  grade: optionalText(40),
  board: optionalText(80),
  description: optionalText(2000),
  displayOrder: order,
});

export const certificationInput = z.object({
  title: required(160, "Title"),
  slug: slugSchema,
  issuer: required(160, "Issuer"),
  issueDate: optionalDate,
  credentialUrl: optionalUrl,
  certificateMediaId: optionalText(40),
  description: optionalText(2000),
  displayOrder: order,
  skillIds: idList,
});

export const achievementInput = z.object({
  title: required(160, "Title"),
  slug: slugSchema,
  organisation: required(160, "Organisation / event"),
  outcome: optionalText(60),
  date: optionalDate,
  description: required(3000, "Description"),
  category: required(60, "Category"),
  featured: z.boolean().default(false),
  mediaAssetId: optionalText(40),
  projectId: optionalText(40),
  displayOrder: order,
});

export const leadershipInput = z.object({
  organisation: required(160, "Organisation"),
  role: required(120, "Role"),
  slug: slugSchema,
  startDate: optionalDate,
  endDate: optionalDate,
  description: required(2000, "Description"),
  responsibilities: stringList(),
  displayOrder: order,
});

export const profileInput = z.object({
  name: required(120, "Name"),
  headline: required(200, "Headline"),
  professionalSummary: required(2000, "Summary"),
  biography: required(6000, "Biography"),
  location: optionalText(120),
  email: z.string().trim().email("Enter a valid email.").max(200),
  githubUrl: optionalUrl,
  linkedinUrl: optionalUrl,
  profileImageId: optionalText(40),
  resumeAssetId: optionalText(40),
  availabilityStatus: optionalText(120),
});

export const settingsInput = z.object({
  seo: z.object({
    siteTitle: required(80, "Site title"),
    siteDescription: required(200, "Site description"),
    keywords: stringList(30, 40),
  }),
  footer: z.object({ tagline: required(120, "Footer tagline") }),
});
export type SiteSettings = z.infer<typeof settingsInput>;

/* ------------------------------------------------------------------ */
/* Contact                                                             */
/* ------------------------------------------------------------------ */

export const INQUIRY_TYPES = ["EMPLOYMENT", "FREELANCE", "COLLABORATION", "TECHNICAL_DISCUSSION", "OTHER"] as const;
export const INQUIRY_LABELS: Record<(typeof INQUIRY_TYPES)[number], string> = {
  EMPLOYMENT: "Employment",
  FREELANCE: "Freelance",
  COLLABORATION: "Collaboration",
  TECHNICAL_DISCUSSION: "Technical discussion",
  OTHER: "Other",
};

export const contactInput = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(100),
  email: z.string().trim().email("Please enter a valid email address.").max(200),
  subject: z.string().trim().min(3, "Please add a short subject.").max(150),
  message: z.string().trim().min(10, "Please write at least 10 characters.").max(5000),
  inquiryType: z.enum(INQUIRY_TYPES).default("OTHER"),
  relatedProjectSlug: z
    .union([z.literal(""), z.null(), slugSchema])
    .optional()
    .transform((v) => v || null),
  /** Honeypot — must stay empty. */
  company: z.string().max(200).optional().default(""),
  /** ms since the form was rendered, for a minimum fill-time check. */
  elapsedMs: z.coerce.number().int().min(0).max(1000 * 60 * 60 * 24).optional(),
});

export const messageUpdateInput = z.object({ status: z.enum(["NEW", "READ", "REPLIED", "ARCHIVED"]) });

export const loginInput = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email.").max(200),
  password: z.string().min(1, "Enter your password.").max(200),
});

export const analyticsInput = z.object({
  type: z.enum(["PAGE_VIEW", "PROJECT_VIEW", "RESUME_DOWNLOAD", "CONTACT_SUBMIT", "CTA_CLICK"]),
  path: z.string().trim().startsWith("/").max(300),
  projectSlug: z.union([z.literal(""), slugSchema]).optional(),
  label: trimmed(80).optional(),
  referrer: z.string().max(500).optional(),
});

export const mediaRegisterInput = z.object({
  publicId: z.string().min(1).max(300),
  version: z.union([z.number(), z.string()]),
  signature: z.string().min(1).max(100),
  resourceType: z.enum(["image", "video", "raw"]),
  format: z.string().max(20).optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  bytes: z.number().int().positive(),
  secureUrl: z.string().url().startsWith("https://res.cloudinary.com/"),
  originalFilename: z.string().max(255).optional(),
  altText: optionalText(200),
});

export const mediaUpdateInput = z.object({ altText: optionalText(200) });
