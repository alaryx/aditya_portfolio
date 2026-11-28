import { createHash } from "node:crypto";

/**
 * Cloudinary integration over its REST API (no SDK needed).
 * Secrets stay on the server: the browser only ever receives a short-lived
 * signature for a specific, server-chosen set of upload parameters.
 */

export { UPLOAD_RULES, type UploadKind } from "@/lib/upload-rules";
import { UPLOAD_RULES, type UploadKind } from "@/lib/upload-rules";

export const CLOUDINARY_FOLDER = "portfolio";

type Config = { cloudName: string; apiKey: string; apiSecret: string };

export function cloudinaryConfig(): Config | null {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

export const isCloudinaryConfigured = () => cloudinaryConfig() !== null;

/** Cloudinary signature: SHA-1 of `k=v&…` (keys sorted, empty values skipped) + API secret. */
export function signParams(params: Record<string, string | number | undefined>, apiSecret: string) {
  const toSign = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== "")
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(toSign + apiSecret).digest("hex");
}

/** Parameters the browser needs to upload one file directly to Cloudinary. */
export function createUploadSignature(kind: UploadKind, nowSeconds: number) {
  const config = cloudinaryConfig();
  if (!config) return null;
  const params = {
    timestamp: nowSeconds,
    folder: `${CLOUDINARY_FOLDER}/${kind}`,
    allowed_formats: UPLOAD_RULES[kind].formats.join(","),
  };
  return {
    cloudName: config.cloudName,
    apiKey: config.apiKey,
    uploadUrl: `https://api.cloudinary.com/v1_1/${config.cloudName}/${kind}/upload`,
    signature: signParams(params, config.apiSecret),
    ...params,
  };
}

/**
 * Cloudinary signs its upload response with `public_id` + `version`.
 * Verifying it proves the metadata the browser forwards really came from Cloudinary.
 */
export function verifyUploadResponse(publicId: string, version: number | string, signature: string) {
  const config = cloudinaryConfig();
  if (!config) return false;
  return signParams({ public_id: publicId, version }, config.apiSecret) === signature;
}

export async function destroyAsset(publicId: string, kind: UploadKind) {
  const config = cloudinaryConfig();
  if (!config) throw new Error("Cloudinary is not configured.");
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signParams({ public_id: publicId, timestamp, invalidate: "true" }, config.apiSecret);
  const body = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    invalidate: "true",
    api_key: config.apiKey,
    signature,
  });
  const res = await fetch(`https://api.cloudinary.com/v1_1/${config.cloudName}/${kind}/destroy`, { method: "POST", body });
  const data = (await res.json().catch(() => ({}))) as { result?: string };
  // "not found" means it's already gone — safe to drop the DB record.
  if (!res.ok || (data.result !== "ok" && data.result !== "not found")) {
    throw new Error(`Cloudinary destroy failed (${data.result ?? res.status}).`);
  }
}

export const kindFromResourceType = (t: "IMAGE" | "VIDEO" | "RAW"): UploadKind =>
  t === "IMAGE" ? "image" : t === "VIDEO" ? "video" : "raw";

export { optimisedImageUrl } from "@/lib/media-url";
