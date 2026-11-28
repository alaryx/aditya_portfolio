import { toMonthValue } from "@/lib/format";

import type { MediaItem } from "@/components/admin/ProjectMediaManager";

/** Empty form for a new project. */
export const EMPTY_PROJECT = {
  title: "",
  slug: "",
  category: "",
  shortDescription: "",
  fullDescription: "",
  problemStatement: "",
  proposedSolution: "",
  architecture: null,
  keyFeatures: [],
  contributions: [],
  technicalChallenges: [],
  engineeringDecisions: [],
  learnings: [],
  csConcepts: [],
  role: "",
  startDate: "",
  endDate: "",
  githubUrl: "",
  liveUrl: "",
  featured: false,
  status: "DRAFT",
  displayOrder: 0,
  accentColor: "",
  previewKey: "",
  seoTitle: "",
  seoDescription: "",
  skillIds: [],
  experienceIds: [],
};

type DbProject = Record<string, unknown> & {
  skills: { skillId: string }[];
  experiences: { experienceId: string }[];
  media: {
    assetId: string;
    mediaType: MediaItem["mediaType"];
    altText: string | null;
    caption: string | null;
    isFeatured: boolean;
    asset: MediaItem["asset"];
  }[];
};

const s = (v: unknown) => (typeof v === "string" ? v : "");

/** DB record → editor values (dates as YYYY-MM, nulls as empty strings). */
export function projectToForm(p: DbProject) {
  return {
    ...EMPTY_PROJECT,
    ...p,
    problemStatement: s(p.problemStatement),
    proposedSolution: s(p.proposedSolution),
    role: s(p.role),
    githubUrl: s(p.githubUrl),
    liveUrl: s(p.liveUrl),
    accentColor: s(p.accentColor),
    previewKey: s(p.previewKey),
    seoTitle: s(p.seoTitle),
    seoDescription: s(p.seoDescription),
    startDate: toMonthValue(p.startDate as Date | null),
    endDate: toMonthValue(p.endDate as Date | null),
    architecture: p.architecture ?? null,
    skillIds: p.skills.map((x) => x.skillId),
    experienceIds: p.experiences.map((x) => x.experienceId),
  };
}

export function projectMedia(p: DbProject): MediaItem[] {
  return p.media.map((m) => ({
    assetId: m.assetId,
    mediaType: m.mediaType,
    altText: m.altText ?? m.asset.altText ?? "",
    caption: m.caption ?? "",
    isFeatured: m.isFeatured,
    asset: m.asset,
  }));
}
