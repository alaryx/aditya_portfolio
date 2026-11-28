import { describe, expect, it, vi } from "vitest";

import { DUMMY_HASH, hashPassword, verifyPassword } from "@/lib/auth/password";
import { signParams } from "@/lib/cloudinary";
import { formatBytes, formatRange, toMonthValue } from "@/lib/format";
import { optimisedImageUrl } from "@/lib/media-url";
import { slugify, SLUG_PATTERN } from "@/lib/slug";
import { checkFile } from "@/lib/upload-rules";

describe("slugify", () => {
  it("creates URL-safe slugs", () => {
    expect(slugify("Inchi & Indi")).toBe("inchi-and-indi");
    expect(slugify("  Next.js 16 / React 19  ")).toBe("next-js-16-react-19");
    expect(slugify("C++")).toBe("c-plus-plus");
    expect(slugify("Café Déjà Vu")).toBe("cafe-deja-vu");
  });
  it("output always matches the slug pattern", () => {
    for (const s of ["Hello World", "a--b", "Ünïcödé", "x", "A1 B2 — C3"]) expect(slugify(s)).toMatch(SLUG_PATTERN);
  });
});

describe("password hashing", () => {
  it("verifies the right password and rejects others", async () => {
    const hash = await hashPassword("correct horse battery staple");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(hash).not.toContain("correct horse");
    expect(await verifyPassword("correct horse battery staple", hash)).toBe(true);
    expect(await verifyPassword("wrong", hash)).toBe(false);
  });
  it("salts every hash", async () => {
    expect(await hashPassword("same")).not.toBe(await hashPassword("same"));
  });
  it("rejects the dummy hash and malformed hashes without throwing", async () => {
    expect(await verifyPassword("anything", DUMMY_HASH)).toBe(false);
    expect(await verifyPassword("anything", "not-a-hash")).toBe(false);
  });
});

describe("cloudinary signing", () => {
  it("matches Cloudinary's documented signature example", () => {
    // From Cloudinary's "Generating authentication signatures" documentation.
    const sig = signParams({ eager: "w_400,h_300,c_pad|w_260,h_200,c_crop", public_id: "sample_image", timestamp: 1315060510 }, "abcd");
    expect(sig).toBe("bfd09f95f331f558cbd1320e67aa8d488770583e");
  });
  it("ignores empty values and key order", () => {
    expect(signParams({ b: 2, a: 1, c: "" }, "s")).toBe(signParams({ a: 1, b: 2 }, "s"));
  });
});

describe("upload rules", () => {
  const file = (name: string, size: number) => ({ name, size }) as File;
  it("accepts allowed types within limits", () => {
    expect(checkFile(file("shot.png", 1024), "image")).toBeNull();
    expect(checkFile(file("resume.pdf", 1024), "raw")).toBeNull();
  });
  it("rejects wrong types and oversized files", () => {
    expect(checkFile(file("script.exe", 10), "image")).toMatch(/must be one of/);
    expect(checkFile(file("big.png", 11 * 1024 * 1024), "image")).toMatch(/larger than/);
  });
});

describe("formatting", () => {
  it("formats date ranges deterministically in UTC", () => {
    expect(formatRange("2026-05-01T00:00:00Z", "2026-07-01T00:00:00Z")).toBe("May 2026 – Jul 2026");
    expect(formatRange("2024-01-01T00:00:00Z", "2028-01-01T00:00:00Z", { precision: "year" })).toBe("2024 – 2028");
    expect(formatRange("2026-05-01T00:00:00Z", null, { current: true })).toBe("May 2026 – Present");
    expect(toMonthValue("2026-05-01T00:00:00Z")).toBe("2026-05");
  });
  it("formats bytes", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(3 * 1024 * 1024)).toBe("3.0 MB");
  });
  it("adds delivery transformations only to Cloudinary images", () => {
    expect(optimisedImageUrl("https://res.cloudinary.com/x/image/upload/v1/a.png", 320)).toBe("https://res.cloudinary.com/x/image/upload/f_auto,q_auto,w_320,c_limit/v1/a.png");
    expect(optimisedImageUrl("https://res.cloudinary.com/x/video/upload/v1/a.mp4")).toBe("https://res.cloudinary.com/x/video/upload/v1/a.mp4");
  });
});

describe("cache invalidation fan-out", () => {
  it("revalidates related content types", async () => {
    const revalidateTag = vi.fn();
    vi.doMock("next/cache", () => ({ revalidateTag }));
    const { invalidate } = await import("@/lib/cache-tags");
    invalidate("projects");
    const tags = revalidateTag.mock.calls.map((c) => c[0]);
    expect(tags).toEqual(expect.arrayContaining(["projects", "skills", "experience"]));
    expect(revalidateTag.mock.calls.every((c) => c[1]?.expire === 0)).toBe(true);
    vi.doUnmock("next/cache");
  });
});
