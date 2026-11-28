import { describe, expect, it } from "vitest";

import { architectureSchema, contactInput, experienceInput, optionalUrl, projectInput, settingsInput } from "@/lib/validations";

const validProject = {
  title: "Test",
  slug: "test",
  category: "Web",
  shortDescription: "Short.",
  fullDescription: "Long.",
};

describe("projectInput", () => {
  it("applies safe defaults", () => {
    const p = projectInput.parse(validProject);
    expect(p.status).toBe("DRAFT");
    expect(p.featured).toBe(false);
    expect(p.skillIds).toEqual([]);
    expect(p.githubUrl).toBeNull();
  });
  it("rejects bad slugs, non-http URLs and unknown statuses", () => {
    expect(projectInput.safeParse({ ...validProject, slug: "Bad Slug" }).success).toBe(false);
    expect(projectInput.safeParse({ ...validProject, githubUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(projectInput.safeParse({ ...validProject, status: "LIVE" }).success).toBe(false);
  });
  it("turns empty optional strings into null and strips blank list items", () => {
    const p = projectInput.parse({ ...validProject, problemStatement: "  ", liveUrl: "", keyFeatures: ["a", "", "b"] });
    expect(p.problemStatement).toBeNull();
    expect(p.liveUrl).toBeNull();
    expect(p.keyFeatures).toEqual(["a", "b"]);
  });
  it("parses month dates to UTC", () => {
    const p = projectInput.parse({ ...validProject, startDate: "2026-05" });
    expect(p.startDate?.toISOString()).toBe("2026-05-01T00:00:00.000Z");
  });
});

describe("architectureSchema", () => {
  const nodes = [
    { id: "a", label: "A", kind: "client" as const },
    { id: "b", label: "B", kind: "server" as const },
  ];
  it("accepts connected nodes", () => {
    expect(architectureSchema.safeParse({ nodes, edges: [{ from: "a", to: "b" }] }).success).toBe(true);
  });
  it("rejects edges to unknown nodes and duplicate ids", () => {
    expect(architectureSchema.safeParse({ nodes, edges: [{ from: "a", to: "zzz" }] }).success).toBe(false);
    expect(architectureSchema.safeParse({ nodes: [...nodes, nodes[0]], edges: [] }).success).toBe(false);
  });
});

describe("experienceInput", () => {
  it("requires end after start", () => {
    const base = { company: "C", role: "R", slug: "r", summary: "S", description: "D", startDate: "2026-07" };
    expect(experienceInput.safeParse({ ...base, endDate: "2026-05" }).success).toBe(false);
    expect(experienceInput.safeParse({ ...base, endDate: "2026-08" }).success).toBe(true);
  });
});

describe("contactInput", () => {
  const ok = { name: "Ada", email: "ada@example.com", subject: "Hello", message: "A message long enough." };
  it("accepts a valid message with defaults", () => {
    const c = contactInput.parse(ok);
    expect(c.inquiryType).toBe("OTHER");
    expect(c.relatedProjectSlug).toBeNull();
  });
  it("rejects invalid email, short message and unknown inquiry types", () => {
    expect(contactInput.safeParse({ ...ok, email: "nope" }).success).toBe(false);
    expect(contactInput.safeParse({ ...ok, message: "short" }).success).toBe(false);
    expect(contactInput.safeParse({ ...ok, inquiryType: "SPAM" }).success).toBe(false);
  });
});

describe("misc", () => {
  it("optionalUrl only allows http(s)", () => {
    expect(optionalUrl.safeParse("ftp://x.y").success).toBe(false);
    expect(optionalUrl.parse("https://github.com/alaryx")).toBe("https://github.com/alaryx");
  });
  it("settings require their keys", () => {
    expect(settingsInput.safeParse({ seo: { siteTitle: "", siteDescription: "d" }, footer: { tagline: "t" } }).success).toBe(false);
  });
});
