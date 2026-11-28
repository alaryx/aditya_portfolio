/** Upload limits shared by the browser (early feedback) and the server (enforcement). */
export type UploadKind = "image" | "video" | "raw";

export const UPLOAD_RULES: Record<UploadKind, { formats: string[]; maxBytes: number; label: string; accept: string }> = {
  image: { formats: ["jpg", "jpeg", "png", "webp", "avif", "gif"], maxBytes: 10 * 1024 * 1024, label: "Image", accept: "image/jpeg,image/png,image/webp,image/avif,image/gif" },
  video: { formats: ["mp4", "webm", "mov"], maxBytes: 100 * 1024 * 1024, label: "Video", accept: "video/mp4,video/webm,video/quicktime" },
  raw: { formats: ["pdf"], maxBytes: 10 * 1024 * 1024, label: "PDF", accept: "application/pdf" },
};

export function extensionOf(filename: string) {
  return filename.split(".").pop()?.toLowerCase() ?? "";
}

/** Returns an error message, or null when the file is acceptable. */
export function checkFile(file: File, kind: UploadKind): string | null {
  const rules = UPLOAD_RULES[kind];
  if (!rules.formats.includes(extensionOf(file.name))) return `${rules.label} must be one of: ${rules.formats.join(", ")}.`;
  if (file.size > rules.maxBytes) return `${rules.label} is larger than ${Math.round(rules.maxBytes / 1024 / 1024)} MB.`;
  return null;
}

export function kindForFile(file: File): UploadKind | null {
  const ext = extensionOf(file.name);
  return (Object.keys(UPLOAD_RULES) as UploadKind[]).find((k) => UPLOAD_RULES[k].formats.includes(ext)) ?? null;
}
