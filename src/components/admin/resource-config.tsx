"use client";

import type { ReactNode } from "react";

import type { FieldDef, Option, Values } from "@/components/admin/fields";
import { formatMonthYear, formatRange, toMonthValue } from "@/lib/format";

export type RelationOptions = {
  skills: Option[];
  projects: Option[];
  experiences: Option[];
  categories: Option[];
};

type Row = Record<string, unknown> & { id: string };

export type ResourceConfig = {
  label: string;
  plural: string;
  /** Short line shown above the table. */
  description: string;
  columns: { label: string; render: (row: Row) => ReactNode; className?: string }[];
  fields: (o: RelationOptions) => FieldDef[];
  defaults: Values;
  /** API record → form values. */
  toForm: (record: Row) => Values;
  reorderable: boolean;
  /** Public URL for "view" links, when one exists. */
  publicHref?: (row: Row) => string | null;
};

const str = (v: unknown) => (typeof v === "string" ? v : "");
const ids = (rows: unknown, key: string) => (Array.isArray(rows) ? rows.map((r) => (r as Record<string, string>)[key]) : []);

export const Badge = ({ tone = "muted", children }: { tone?: "green" | "blue" | "muted" | "amber"; children: ReactNode }) => {
  const tones = {
    green: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
    blue: "border-accent/35 bg-accent-soft/60 text-sky",
    amber: "border-amber-400/30 bg-amber-400/10 text-amber-200",
    muted: "border-border text-muted",
  };
  return <span className={`inline-flex rounded-md border px-1.5 py-0.5 font-mono text-[10px] ${tones[tone]}`}>{children}</span>;
};

export const RESOURCE_CONFIG: Record<string, ResourceConfig> = {
  experience: {
    label: "Experience",
    plural: "Experience",
    description: "Professional roles on the timeline, resume and skill pages. Drafts stay private until published.",
    reorderable: true,
    publicHref: (r) => (r.published ? `/experience/${r.slug}` : null),
    columns: [
      { label: "Role", render: (r) => <span className="font-medium text-foreground">{str(r.role)}</span> },
      { label: "Company", render: (r) => str(r.company), className: "hidden md:table-cell" },
      { label: "Dates", render: (r) => formatRange(r.startDate as string, r.endDate as string, { current: Boolean(r.current) }), className: "hidden lg:table-cell" },
      { label: "Status", render: (r) => (r.published ? <Badge tone="green">published</Badge> : <Badge>draft</Badge>) },
    ],
    defaults: {
      company: "",
      role: "",
      slug: "",
      employmentType: "INTERNSHIP",
      location: "",
      summary: "",
      description: "",
      startDate: "",
      endDate: "",
      current: false,
      responsibilities: [],
      achievements: [],
      lifecycle: [],
      highlights: [],
      userRoles: [],
      mentor: "",
      featured: false,
      published: false,
      displayOrder: 0,
      skillIds: [],
      projectIds: [],
    },
    toForm: (r) => ({
      ...r,
      location: str(r.location),
      mentor: str(r.mentor),
      startDate: toMonthValue(r.startDate as string),
      endDate: toMonthValue(r.endDate as string),
      highlights: (r.highlights as unknown[]) ?? [],
      userRoles: (r.userRoles as unknown[]) ?? [],
      skillIds: ids(r.skills, "skillId"),
      projectIds: ids(r.projects, "projectId"),
    }),
    fields: (o) => [
      { name: "role", label: "Role", type: "text", required: true },
      { name: "company", label: "Company", type: "text", required: true },
      { name: "slug", label: "Slug", type: "slug", from: "role", required: true },
      {
        name: "employmentType",
        label: "Employment type",
        type: "select",
        options: [
          { value: "INTERNSHIP", label: "Internship" },
          { value: "FULL_TIME", label: "Full-time" },
          { value: "PART_TIME", label: "Part-time" },
          { value: "CONTRACT", label: "Contract" },
          { value: "FREELANCE", label: "Freelance" },
        ],
      },
      { name: "location", label: "Location", type: "text" },
      { name: "mentor", label: "Mentor", type: "text", help: "Optional." },
      { name: "startDate", label: "Start", type: "month", required: true },
      { name: "endDate", label: "End", type: "month", help: "Leave empty if ongoing." },
      { name: "current", label: "Current role", type: "checkbox", help: "Shows “Present” instead of an end date." },
      { name: "published", label: "Published", type: "checkbox", help: "Visible on the public site and resume." },
      { name: "summary", label: "Summary", type: "textarea", rows: 3, required: true, wide: true },
      { name: "description", label: "Detailed description", type: "textarea", rows: 6, required: true, wide: true },
      { name: "responsibilities", label: "Responsibilities", type: "list" },
      { name: "achievements", label: "Achievements / outcomes", type: "list" },
      { name: "lifecycle", label: "Lifecycle stages", type: "list", placeholder: "e.g. Schema" },
      { name: "highlights", label: "Highlights", type: "pairs", keys: ["title", "detail"], labels: ["Title", "Detail"] },
      { name: "userRoles", label: "User roles served", type: "pairs", keys: ["name", "scope"], labels: ["Role", "What they can do"] },
      { name: "skillIds", label: "Technologies", type: "multiselect", options: o.skills },
      { name: "projectIds", label: "Related projects", type: "multiselect", options: o.projects },
      { name: "featured", label: "Featured", type: "checkbox" },
      { name: "displayOrder", label: "Display order", type: "number" },
    ],
  },

  education: {
    label: "Education record",
    plural: "Education",
    description: "Shown on /education, the About page and the resume.",
    reorderable: true,
    columns: [
      { label: "Qualification", render: (r) => <span className="font-medium text-foreground">{`${str(r.qualification)}${r.fieldOfStudy ? ` — ${str(r.fieldOfStudy)}` : ""}`}</span> },
      { label: "Institution", render: (r) => str(r.institution), className: "hidden md:table-cell" },
      { label: "Grade", render: (r) => str(r.grade) || "—", className: "hidden lg:table-cell" },
    ],
    defaults: { institution: "", qualification: "", fieldOfStudy: "", location: "", startDate: "", endDate: "", grade: "", board: "", description: "", displayOrder: 0 },
    toForm: (r) => ({
      ...r,
      fieldOfStudy: str(r.fieldOfStudy),
      location: str(r.location),
      grade: str(r.grade),
      board: str(r.board),
      description: str(r.description),
      startDate: toMonthValue(r.startDate as string),
      endDate: toMonthValue(r.endDate as string),
    }),
    fields: () => [
      { name: "institution", label: "Institution", type: "text", required: true },
      { name: "qualification", label: "Qualification", type: "text", required: true, help: "e.g. B.Tech, Class XII" },
      { name: "fieldOfStudy", label: "Field of study", type: "text" },
      { name: "location", label: "Location", type: "text" },
      { name: "startDate", label: "Start", type: "month", help: "Rendered as year only." },
      { name: "endDate", label: "End", type: "month", help: "Rendered as year only." },
      { name: "board", label: "Board", type: "text", help: "e.g. CBSE" },
      { name: "grade", label: "Grade / score", type: "text", help: "As written on the record, e.g. 80.2%" },
      { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "displayOrder", label: "Display order", type: "number" },
    ],
  },

  certifications: {
    label: "Certification",
    plural: "Certifications",
    description: "Only add a verification URL if a real one exists.",
    reorderable: true,
    publicHref: (r) => `/certifications#${r.slug}`,
    columns: [
      { label: "Title", render: (r) => <span className="font-medium text-foreground">{str(r.title)}</span> },
      { label: "Issuer", render: (r) => str(r.issuer), className: "hidden md:table-cell" },
      { label: "Issued", render: (r) => formatMonthYear(r.issueDate as string) || "—", className: "hidden lg:table-cell" },
      { label: "File", render: (r) => (r.certificateMediaId ? <Badge tone="blue">attached</Badge> : <Badge>none</Badge>) },
    ],
    defaults: { title: "", slug: "", issuer: "", issueDate: "", credentialUrl: "", certificateMediaId: null, description: "", displayOrder: 0, skillIds: [] },
    toForm: (r) => ({
      ...r,
      issueDate: toMonthValue(r.issueDate as string),
      credentialUrl: str(r.credentialUrl),
      description: str(r.description),
      skillIds: ids(r.skills, "skillId"),
    }),
    fields: (o) => [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "slug", label: "Slug", type: "slug", from: "title", required: true },
      { name: "issuer", label: "Issuer", type: "text", required: true },
      { name: "issueDate", label: "Issued", type: "month" },
      { name: "credentialUrl", label: "Verification URL", type: "url", wide: true, help: "Leave empty unless the issuer provides a real verification link." },
      { name: "certificateMediaId", label: "Certificate image", type: "media", kind: "image" },
      { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "skillIds", label: "Related technologies", type: "multiselect", options: o.skills },
      { name: "displayOrder", label: "Display order", type: "number" },
    ],
  },

  achievements: {
    label: "Achievement",
    plural: "Achievements",
    description: "Hackathons, awards and other verified recognition.",
    reorderable: true,
    publicHref: (r) => `/achievements/${r.slug}`,
    columns: [
      { label: "Title", render: (r) => <span className="font-medium text-foreground">{str(r.title)}</span> },
      { label: "Event", render: (r) => str(r.organisation), className: "hidden md:table-cell" },
      { label: "Outcome", render: (r) => (r.outcome ? <Badge tone={r.outcome === "Winner" ? "blue" : "muted"}>{str(r.outcome)}</Badge> : "—") },
    ],
    defaults: { title: "", slug: "", organisation: "", outcome: "", date: "", description: "", category: "Hackathon", featured: false, mediaAssetId: null, projectId: "", displayOrder: 0 },
    toForm: (r) => ({ ...r, outcome: str(r.outcome), date: toMonthValue(r.date as string), projectId: str(r.projectId) }),
    fields: (o) => [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "slug", label: "Slug", type: "slug", from: "title", required: true },
      { name: "organisation", label: "Organisation / event", type: "text", required: true },
      { name: "outcome", label: "Outcome", type: "text", help: "e.g. Winner, Participant" },
      { name: "category", label: "Category", type: "text", required: true },
      { name: "date", label: "Date", type: "month", help: "Optional — leave empty if only the year is known (put it in the event name)." },
      { name: "description", label: "Description", type: "textarea", required: true, wide: true },
      { name: "projectId", label: "Related project", type: "select", options: o.projects, allowEmpty: "None" },
      { name: "mediaAssetId", label: "Image", type: "media", kind: "image" },
      { name: "featured", label: "Featured on home page", type: "checkbox" },
      { name: "displayOrder", label: "Display order", type: "number" },
    ],
  },

  leadership: {
    label: "Leadership role",
    plural: "Leadership",
    description: "Community and leadership activities shown on /experience and the resume.",
    reorderable: true,
    columns: [
      { label: "Role", render: (r) => <span className="font-medium text-foreground">{str(r.role)}</span> },
      { label: "Organisation", render: (r) => str(r.organisation), className: "hidden md:table-cell" },
      { label: "Years", render: (r) => formatRange(r.startDate as string, r.endDate as string, { precision: "year" }) || "—", className: "hidden lg:table-cell" },
    ],
    defaults: { organisation: "", role: "", slug: "", startDate: "", endDate: "", description: "", responsibilities: [], displayOrder: 0 },
    toForm: (r) => ({ ...r, startDate: toMonthValue(r.startDate as string), endDate: toMonthValue(r.endDate as string) }),
    fields: () => [
      { name: "role", label: "Role", type: "text", required: true },
      { name: "organisation", label: "Organisation", type: "text", required: true },
      { name: "slug", label: "Slug", type: "slug", from: "organisation", required: true },
      { name: "startDate", label: "Start", type: "month", help: "Rendered as year only." },
      { name: "endDate", label: "End", type: "month", help: "Rendered as year only." },
      { name: "description", label: "Description", type: "textarea", required: true, wide: true },
      { name: "responsibilities", label: "Responsibilities", type: "list" },
      { name: "displayOrder", label: "Display order", type: "number" },
    ],
  },

  skills: {
    label: "Skill",
    plural: "Skills",
    description: "Skills linked to projects or experience can't be deleted until those links are removed.",
    reorderable: true,
    publicHref: (r) => `/skills/${r.slug}`,
    columns: [
      { label: "Name", render: (r) => <span className="font-medium text-foreground">{str(r.name)}</span> },
      { label: "Category", render: (r) => str((r.category as { name?: string } | undefined)?.name), className: "hidden md:table-cell" },
      {
        label: "Used in",
        render: (r) => {
          const c = r._count as { projects: number; experiences: number; certifications: number };
          return (
            <span className="font-mono text-xs text-muted">
              {c.projects}p · {c.experiences}e · {c.certifications}c
            </span>
          );
        },
      },
      { label: "", render: (r) => (r.featured ? <Badge tone="blue">featured</Badge> : null), className: "hidden sm:table-cell" },
    ],
    defaults: { name: "", slug: "", categoryId: "", description: "", officialUrl: "", logoUrl: "", featured: false, displayOrder: 0, projectIds: [], experienceIds: [] },
    toForm: (r) => ({
      ...r,
      description: str(r.description),
      officialUrl: str(r.officialUrl),
      logoUrl: str(r.logoUrl),
      projectIds: ids(r.projects, "projectId"),
      experienceIds: ids(r.experiences, "experienceId"),
    }),
    fields: (o) => [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "slug", label: "Slug", type: "slug", from: "name", required: true },
      { name: "categoryId", label: "Category", type: "select", options: o.categories, allowEmpty: "Choose a category", required: true },
      { name: "officialUrl", label: "Official documentation", type: "url" },
      { name: "description", label: "Description", type: "textarea", wide: true, help: "What the technology is — shown on its detail page." },
      { name: "logoUrl", label: "Logo URL", type: "url", wide: true, help: "Optional." },
      { name: "projectIds", label: "Used in projects", type: "multiselect", options: o.projects },
      { name: "experienceIds", label: "Used in experience", type: "multiselect", options: o.experiences },
      { name: "featured", label: "Featured on home page", type: "checkbox" },
      { name: "displayOrder", label: "Display order", type: "number" },
    ],
  },

  "skill-categories": {
    label: "Category",
    plural: "Skill categories",
    description: "Categories group skills on /skills. A category must be empty before it can be deleted.",
    reorderable: true,
    columns: [
      { label: "Name", render: (r) => <span className="font-medium text-foreground">{str(r.name)}</span> },
      { label: "Skills", render: (r) => <span className="font-mono text-xs text-muted">{(r._count as { skills: number }).skills}</span> },
    ],
    defaults: { name: "", slug: "", description: "", displayOrder: 0 },
    toForm: (r) => ({ ...r, description: str(r.description) }),
    fields: () => [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "slug", label: "Slug", type: "slug", from: "name", required: true },
      { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "displayOrder", label: "Display order", type: "number" },
    ],
  },
};
