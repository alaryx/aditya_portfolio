import type { Metadata } from "next";

import AdminPage from "@/components/admin/AdminPage";
import type { FieldDef } from "@/components/admin/fields";
import SimpleForm from "@/components/admin/SimpleForm";
import { requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/db";

/** Private, per-request dashboard page: navigations may block on the session check. */
export const instant = false;

export const metadata: Metadata = { title: "Profile & resume" };

const FIELDS: FieldDef[] = [
  { name: "name", label: "Name", type: "text", required: true },
  { name: "email", label: "Public email", type: "email", required: true },
  { name: "headline", label: "Headline", type: "text", required: true, wide: true },
  { name: "professionalSummary", label: "Professional summary", type: "textarea", rows: 4, required: true, wide: true, help: "Home page, About page and resume summary." },
  { name: "biography", label: "Biography", type: "textarea", rows: 8, required: true, wide: true, help: "About page. Separate paragraphs with a blank line." },
  { name: "location", label: "Location", type: "text", help: "City-level only." },
  { name: "availabilityStatus", label: "Availability", type: "text", help: "Leave empty to hide. Only set if accurate." },
  { name: "githubUrl", label: "GitHub URL", type: "url" },
  { name: "linkedinUrl", label: "LinkedIn URL", type: "url" },
  { name: "profileImageId", label: "Profile image", type: "media", kind: "image" },
  { name: "resumeAssetId", label: "Resume PDF", type: "media", kind: "raw", help: "Powers “Download PDF” on /resume. Replace it here to update." },
];

export default async function ProfilePage() {
  await requireAdmin();
  const p = await db.profile.findUnique({ where: { id: "main" } });
  const initial = {
    name: p?.name ?? "",
    email: p?.email ?? "",
    headline: p?.headline ?? "",
    professionalSummary: p?.professionalSummary ?? "",
    biography: p?.biography ?? "",
    location: p?.location ?? "",
    availabilityStatus: p?.availabilityStatus ?? "",
    githubUrl: p?.githubUrl ?? "",
    linkedinUrl: p?.linkedinUrl ?? "",
    profileImageId: p?.profileImageId ?? null,
    resumeAssetId: p?.resumeAssetId ?? null,
  };
  return (
    <AdminPage title="Profile & resume" description="Your public identity across the site, resume and metadata.">
      <SimpleForm endpoint="/api/admin/profile" fields={FIELDS} initial={initial} successMessage="Profile saved. The site and resume are updated." />
    </AdminPage>
  );
}
