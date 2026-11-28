/**
 * Integration tests — run against a live server and the real PostgreSQL
 * database (`npm run dev` or `npm start` first). They are skipped when the
 * server is unreachable or no admin credentials are configured.
 *
 *   TEST_BASE_URL=http://localhost:3000 ADMIN_EMAIL=… ADMIN_PASSWORD=… npm test
 */
import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { PrismaClient } from "@/generated/prisma/client";

const BASE = process.env.TEST_BASE_URL ?? "http://localhost:3000";
const ORIGIN = new URL(BASE).origin;
const run = randomUUID().slice(0, 8);
const ip = `203.0.113.${Math.floor(Math.random() * 250) + 1}`; // TEST-NET-3; isolates rate limits per run

const reachable = await fetch(`${BASE}/robots.txt`).then((r) => r.ok, () => false);
const hasCreds = Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD && process.env.DATABASE_URL);

const db = hasCreds ? new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) }) : null;
let cookie = "";

async function api(path: string, init: { method?: string; body?: unknown; auth?: boolean; origin?: string | null; headers?: Record<string, string> } = {}) {
  const headers: Record<string, string> = { "X-Forwarded-For": ip, ...init.headers };
  if (init.body !== undefined) headers["Content-Type"] = "application/json";
  if (init.origin !== null) headers.Origin = init.origin ?? ORIGIN;
  if (init.auth) headers.Cookie = cookie;
  const res = await fetch(`${BASE}${path}`, {
    method: init.method ?? "GET",
    headers,
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    redirect: "manual",
  });
  const text = await res.text();
  let json: { ok?: boolean; data?: unknown; error?: { code: string; message: string; fields?: Record<string, string[]> } } | null = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* HTML or empty */
  }
  return { status: res.status, json, text, headers: res.headers };
}

describe.skipIf(!reachable || !hasCreds)("API integration", () => {
  const created: { projectId?: string; skillId?: string; categoryId?: string; assetId?: string; messageIds: string[] } = { messageIds: [] };

  beforeAll(async () => {
    const res = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: ORIGIN, "X-Forwarded-For": ip },
      body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }),
    });
    expect(res.status).toBe(200);
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toMatch(/aks_session=/);
    expect(setCookie.toLowerCase()).toContain("httponly");
    expect(setCookie.toLowerCase()).toContain("samesite=lax");
    cookie = setCookie.split(";")[0];
  });

  afterAll(async () => {
    if (!db) return;
    if (created.assetId) await db.projectMedia.deleteMany({ where: { assetId: created.assetId } });
    if (created.projectId) await db.project.deleteMany({ where: { id: created.projectId } });
    if (created.skillId) await db.skill.deleteMany({ where: { id: created.skillId } });
    if (created.categoryId) await db.skillCategory.deleteMany({ where: { id: created.categoryId } });
    if (created.assetId) await db.mediaAsset.deleteMany({ where: { id: created.assetId } });
    await db.contactMessage.deleteMany({ where: { id: { in: created.messageIds } } });
    await db.$disconnect();
  });

  /* ---------------- Authentication & authorization ---------------- */

  it("rejects anonymous access to every admin API", async () => {
    for (const path of ["/api/admin/projects", "/api/admin/messages", "/api/admin/media", "/api/admin/profile", "/api/admin/analytics"]) {
      expect((await api(path)).status, path).toBe(401);
    }
    expect((await api("/api/admin/projects", { method: "POST", body: {} })).status).toBe(401);
  });

  it("redirects anonymous visitors away from dashboard pages", async () => {
    const res = await fetch(`${BASE}/admin/projects`, { redirect: "manual" });
    expect([307, 308]).toContain(res.status);
    expect(res.headers.get("location")).toContain("/admin/login");
  });

  it("rejects cross-origin mutations even with a valid session (CSRF)", async () => {
    expect((await api("/api/admin/education", { method: "POST", body: {}, auth: true, origin: "https://evil.example" })).status).toBe(403);
    expect((await api("/api/admin/education", { method: "POST", body: {}, auth: true, origin: null })).status).toBe(403);
  });

  it("rejects a forged or expired session cookie", async () => {
    const res = await fetch(`${BASE}/api/admin/projects`, { headers: { Cookie: "aks_session=forged-token" } });
    expect(res.status).toBe(401);
  });

  it("rejects a non-admin (VIEWER) account", async () => {
    const { hashPassword } = await import("@/lib/auth/password");
    const email = `viewer-${run}@portfolio.test`;
    await db!.user.create({ data: { email, name: "Viewer", role: "VIEWER", passwordHash: await hashPassword("viewer-password-123") } });
    try {
      const res = await api("/api/auth/login", { method: "POST", body: { email, password: "viewer-password-123" } });
      expect(res.status).toBe(403);
      expect(res.headers.get("set-cookie")).toBeNull();
    } finally {
      await db!.user.delete({ where: { email } });
    }
  });

  it("rate-limits repeated failed logins for an account", async () => {
    const email = `nobody-${run}@portfolio.test`;
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++) statuses.push((await api("/api/auth/login", { method: "POST", body: { email, password: "wrong-password" } })).status);
    expect(statuses.slice(0, 5).every((s) => s === 401)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
  });

  /* ---------------- Validation ---------------- */

  it("returns structured field errors for invalid input", async () => {
    const res = await api("/api/admin/projects", { method: "POST", auth: true, body: { title: "", slug: "Not A Slug" } });
    expect(res.status).toBe(422);
    expect(res.json?.error?.code).toBe("validation_failed");
    expect(res.json?.error?.fields?.slug).toBeDefined();
    expect(res.json?.error?.fields?.title).toBeDefined();
  });

  it("returns 404 for unknown resources and safe errors for bad JSON", async () => {
    expect((await api("/api/admin/not-a-thing", { auth: true })).status).toBe(404);
    const bad = await fetch(`${BASE}/api/admin/projects`, { method: "POST", headers: { Cookie: cookie, Origin: ORIGIN, "Content-Type": "application/json" }, body: "{oops" });
    expect(bad.status).toBe(400);
  });

  /* ---------------- Content lifecycle ---------------- */

  it("keeps drafts private and publishes with immediate revalidation", async () => {
    const slug = `it-project-${run}`;
    const skills = (await api("/api/admin/skills", { auth: true })).json?.data as { id: string; slug: string }[];
    const react = skills.find((s) => s.slug === "react")!;

    const create = await api("/api/admin/projects", {
      method: "POST",
      auth: true,
      body: { title: `IT Project ${run}`, slug, category: "Testing", shortDescription: "Integration test project.", fullDescription: "Created by the test suite.", skillIds: [react.id] },
    });
    expect(create.status).toBe(201);
    created.projectId = (create.json?.data as { id: string }).id;

    // Draft: not public anywhere.
    expect((await api(`/api/projects/${slug}`)).status).toBe(404);
    const listDraft = (await api(`/api/projects?q=${run}`)).json?.data as { items: unknown[] };
    expect(listDraft.items).toHaveLength(0);
    expect(((await api(`/api/search?q=${run}`)).json?.data as unknown[]).length).toBe(0);
    expect((await fetch(`${BASE}/sitemap.xml`).then((r) => r.text())).includes(slug)).toBe(false);

    // Duplicate slug is a conflict, not a crash.
    const dup = await api("/api/admin/projects", { method: "POST", auth: true, body: { title: "Dup", slug, category: "x", shortDescription: "x", fullDescription: "x" } });
    expect(dup.status).toBe(409);

    // Publish → visible right away (tag revalidation, no rebuild).
    const record = (await api(`/api/admin/projects/${created.projectId}`, { auth: true })).json?.data as Record<string, unknown>;
    const publish = await api(`/api/admin/projects/${created.projectId}`, {
      method: "PATCH",
      auth: true,
      body: { ...record, status: "PUBLISHED", skillIds: [react.id], experienceIds: [], architecture: null },
    });
    expect(publish.status).toBe(200);
    expect((await api(`/api/projects/${slug}`)).status).toBe(200);
    const page = await fetch(`${BASE}/projects/${slug}`).then((r) => r.text());
    expect(page).toContain(`IT Project ${run}`);

    // The relation shows up on the related skill.
    const skillsApi = (await api("/api/skills")).json?.data as { skills: { slug: string; projects: { project: { slug: string } }[] }[] }[];
    const reactPublic = skillsApi.flatMap((c) => c.skills).find((s) => s.slug === "react")!;
    expect(reactPublic.projects.some((p) => p.project.slug === slug)).toBe(true);

    // Activity log recorded the change.
    const log = await db!.activityLog.findFirst({ where: { entityId: created.projectId }, orderBy: { createdAt: "desc" } });
    expect(log?.action).toBe("update");
  });

  it("refuses to delete a skill that is still linked, and deletes it once unlinked", async () => {
    const cat = await api("/api/admin/skill-categories", { method: "POST", auth: true, body: { name: `IT Cat ${run}`, slug: `it-cat-${run}` } });
    expect(cat.status).toBe(201);
    created.categoryId = (cat.json?.data as { id: string }).id;

    const skill = await api("/api/admin/skills", {
      method: "POST",
      auth: true,
      body: { name: `IT Skill ${run}`, slug: `it-skill-${run}`, categoryId: created.categoryId, projectIds: [created.projectId] },
    });
    expect(skill.status).toBe(201);
    created.skillId = (skill.json?.data as { id: string }).id;

    // Category with skills can't be deleted either.
    expect((await api(`/api/admin/skill-categories/${created.categoryId}`, { method: "DELETE", auth: true })).status).toBe(409);

    const blocked = await api(`/api/admin/skills/${created.skillId}`, { method: "DELETE", auth: true });
    expect(blocked.status).toBe(409);
    expect(blocked.json?.error?.code).toBe("in_use");

    await db!.projectSkill.deleteMany({ where: { skillId: created.skillId } });
    expect((await api(`/api/admin/skills/${created.skillId}`, { method: "DELETE", auth: true })).status).toBe(200);
    created.skillId = undefined;
    expect((await api(`/api/admin/skill-categories/${created.categoryId}`, { method: "DELETE", auth: true })).status).toBe(200);
    created.categoryId = undefined;
  });

  it("will not delete a media asset that is still referenced", async () => {
    const asset = await db!.mediaAsset.create({
      data: { cloudinaryPublicId: `portfolio/test/${run}`, secureUrl: `https://res.cloudinary.com/demo/image/upload/${run}.png`, resourceType: "IMAGE", bytes: 1234, format: "png" },
    });
    created.assetId = asset.id;
    const link = await api(`/api/admin/project-media/${created.projectId}`, { method: "PUT", auth: true, body: { items: [{ assetId: asset.id, mediaType: "THUMBNAIL", altText: "Test", isFeatured: true }] } });
    expect(link.status).toBe(200);

    const res = await api(`/api/admin/media/${asset.id}`, { method: "DELETE", auth: true });
    expect(res.status).toBe(409);
    expect(await db!.mediaAsset.findUnique({ where: { id: asset.id } })).not.toBeNull();
  });

  it("rejects forged Cloudinary upload registrations", async () => {
    const res = await api("/api/admin/media", {
      method: "POST",
      auth: true,
      body: { publicId: "portfolio/image/fake", version: 1, signature: "0".repeat(40), resourceType: "image", bytes: 10, secureUrl: "https://res.cloudinary.com/demo/image/upload/fake.png" },
    });
    expect([400, 503].includes(res.status) || res.json?.error?.code === "invalid_signature").toBe(true);
    expect(await db!.mediaAsset.findUnique({ where: { cloudinaryPublicId: "portfolio/image/fake" } })).toBeNull();
  });

  it("validates upload requests before signing", async () => {
    const bad = await api("/api/admin/media/signature", { method: "POST", auth: true, body: { kind: "image", bytes: 50 * 1024 * 1024, format: "png" } });
    expect(bad.status).toBe(422);
    const exe = await api("/api/admin/media/signature", { method: "POST", auth: true, body: { kind: "image", bytes: 100, format: "exe" } });
    expect(exe.status).toBe(422);
  });

  /* ---------------- Contact ---------------- */

  it("stores valid contact messages and reports the real email status", async () => {
    const res = await api("/api/contact", {
      method: "POST",
      body: { name: "Integration Test", email: "it@example.com", subject: `IT ${run}`, message: "Hello from the integration test suite.", inquiryType: "COLLABORATION", elapsedMs: 8000 },
    });
    expect(res.status).toBe(201);
    const data = res.json?.data as { stored: boolean; emailStatus: string };
    expect(data.stored).toBe(true);
    expect(["SENT", "FAILED", "NOT_CONFIGURED"]).toContain(data.emailStatus);

    const row = await db!.contactMessage.findFirst({ where: { subject: `IT ${run}` } });
    expect(row).not.toBeNull();
    expect(row!.emailStatus).toBe(data.emailStatus);
    created.messageIds.push(row!.id);

    const inbox = (await api(`/api/admin/messages?q=${run}`, { auth: true })).json?.data as { items: { id: string }[] };
    expect(inbox.items.some((m) => m.id === row!.id)).toBe(true);
  });

  it("rejects invalid contact input and silently drops honeypot spam", async () => {
    expect((await api("/api/contact", { method: "POST", body: { name: "x", email: "bad", subject: "", message: "" } })).status).toBe(422);
    const spam = await api("/api/contact", {
      method: "POST",
      body: { name: "Bot", email: "bot@example.com", subject: `spam ${run}`, message: "Buy things now please", company: "Spam Inc", elapsedMs: 9000 },
    });
    expect(spam.status).toBe(202);
    expect(await db!.contactMessage.findFirst({ where: { subject: `spam ${run}` } })).toBeNull();
  });

  /* ---------------- Analytics ---------------- */

  it("records analytics without personal data and ignores admin paths", async () => {
    const before = await db!.analyticsEvent.count();
    expect((await api("/api/analytics", { method: "POST", body: { type: "PAGE_VIEW", path: `/it-${run}`, referrer: "https://www.linkedin.com/feed?x=1" } })).status).toBe(204);
    expect((await api("/api/analytics", { method: "POST", body: { type: "PAGE_VIEW", path: "/admin/secret" } })).status).toBe(204);
    expect(await db!.analyticsEvent.count()).toBe(before + 1);
    const ev = await db!.analyticsEvent.findFirst({ where: { path: `/it-${run}` } });
    expect(ev?.referrerHost).toBe("www.linkedin.com");
    await db!.analyticsEvent.deleteMany({ where: { path: `/it-${run}` } });
  });
});
