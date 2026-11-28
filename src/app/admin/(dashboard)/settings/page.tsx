import type { Metadata } from "next";
import { CheckCircle2, XCircle } from "lucide-react";

import AdminPage from "@/components/admin/AdminPage";
import type { FieldDef } from "@/components/admin/fields";
import SimpleForm from "@/components/admin/SimpleForm";
import { requireAdmin } from "@/lib/auth/session";
import { integrationStatus } from "@/lib/services/admin-data";
import { getSettings } from "@/lib/services/public";

/** Private, per-request dashboard page: navigations may block on the session check. */
export const instant = false;

export const metadata: Metadata = { title: "Settings" };

const FIELDS: FieldDef[] = [
  { name: "siteTitle", label: "Default site title", type: "text", required: true, wide: true },
  { name: "siteDescription", label: "Default meta description", type: "textarea", rows: 3, required: true, wide: true },
  { name: "keywords", label: "Keywords", type: "list" },
  { name: "tagline", label: "Footer tagline", type: "text", required: true, wide: true },
];

const INTEGRATIONS = [
  { key: "database", label: "PostgreSQL", vars: "DATABASE_URL" },
  { key: "cloudinary", label: "Cloudinary media", vars: "CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET" },
  { key: "resend", label: "Resend email notifications", vars: "RESEND_API_KEY, CONTACT_TO_EMAIL (CONTACT_FROM_EMAIL optional)" },
  { key: "siteUrl", label: "Canonical site URL", vars: "NEXT_PUBLIC_SITE_URL" },
] as const;

export default async function SettingsPage() {
  await requireAdmin();
  const s = await getSettings();
  const status = integrationStatus();
  return (
    <AdminPage title="Settings" description="Site-wide SEO defaults and footer. Contact details and social links live in Profile.">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <SimpleForm
          endpoint="/api/admin/settings"
          fields={FIELDS}
          initial={{ siteTitle: s.seo.siteTitle, siteDescription: s.seo.siteDescription, keywords: s.seo.keywords, tagline: s.footer.tagline }}
          toPayload="settings"
          successMessage="Settings saved."
        />
        <aside className="rounded-xl border border-border p-5" aria-labelledby="int-h">
          <h2 id="int-h" className="font-semibold">
            Integrations
          </h2>
          <p className="mt-1 text-xs text-subtle">Secrets are set as server environment variables and are never shown here.</p>
          <ul className="mt-4 space-y-3">
            {INTEGRATIONS.map((i) => (
              <li key={i.key} className="flex items-start gap-2.5 text-sm">
                {status[i.key] ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-300" aria-hidden="true" />
                ) : (
                  <XCircle className="mt-0.5 size-4 shrink-0 text-subtle" aria-hidden="true" />
                )}
                <span>
                  <span className="block">{i.label}</span>
                  <span className="font-mono text-[10px] text-subtle">{i.vars}</span>
                  <span className="sr-only">{status[i.key] ? "configured" : "not configured"}</span>
                </span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </AdminPage>
  );
}
