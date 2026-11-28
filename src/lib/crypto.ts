import { createHash, createHmac, randomBytes } from "node:crypto";

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/** Keyed hash for identifiers we must compare but never store raw (IPs, emails). */
export function keyedHash(value: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set.");
  return createHmac("sha256", secret).update(value).digest("hex");
}

export const randomToken = (bytes = 32) => randomBytes(bytes).toString("base64url");
