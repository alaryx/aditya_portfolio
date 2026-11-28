import { revalidateTag } from "next/cache";

/**
 * Cache tags for public content. Public getters tag their `use cache` entries;
 * admin mutations invalidate them, so changes appear without a rebuild.
 */
export const TAGS = {
  projects: "projects",
  skills: "skills",
  experience: "experience",
  education: "education",
  certifications: "certifications",
  achievements: "achievements",
  leadership: "leadership",
  profile: "profile",
  settings: "settings",
} as const;

export type ContentTag = (typeof TAGS)[keyof typeof TAGS];

/**
 * Relationship fan-out: changing one entity can change pages of another
 * (e.g. a project's skills appear on /skills/[slug]).
 */
const RELATED: Record<ContentTag, ContentTag[]> = {
  projects: ["projects", "skills", "experience", "achievements"],
  skills: ["skills", "projects", "experience", "certifications"],
  experience: ["experience", "skills", "projects"],
  education: ["education"],
  certifications: ["certifications", "skills"],
  achievements: ["achievements", "projects"],
  leadership: ["leadership"],
  profile: ["profile"],
  settings: ["settings"],
};

/** Expire immediately so the admin sees their change on the next request. */
export function invalidate(...tags: ContentTag[]) {
  const all = new Set(tags.flatMap((t) => RELATED[t]));
  for (const tag of all) revalidateTag(tag, { expire: 0 });
}
