"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Save } from "lucide-react";

import { adminFetch, fieldErrors } from "@/components/admin/api";
import { useFeedback } from "@/components/admin/Feedback";
import { FormFields, type FieldDef, type Values } from "@/components/admin/fields";

/** Single-record form (profile, settings): PUT the whole object, show field errors. */
export default function SimpleForm({
  endpoint,
  fields,
  initial,
  toPayload,
  successMessage,
}: {
  endpoint: string;
  fields: FieldDef[];
  initial: Values;
  /** Map flat form values to the API shape (e.g. nested settings). */
  toPayload?: "settings";
  successMessage: string;
}) {
  const router = useRouter();
  const { toast } = useFeedback();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const payload = () =>
    toPayload === "settings"
      ? {
          seo: { siteTitle: values.siteTitle, siteDescription: values.siteDescription, keywords: values.keywords },
          footer: { tagline: values.tagline },
        }
      : values;

  const save = async () => {
    setSaving(true);
    const r = await adminFetch(endpoint, { method: "PUT", body: payload() });
    setSaving(false);
    if (!r.ok) {
      // Settings errors arrive as "seo.siteTitle" — map back to flat field names.
      const raw = fieldErrors(r.error.fields);
      const flat: Record<string, string> = { ...raw };
      for (const [k, v] of Object.entries(r.error.fields ?? {})) flat[k.split(".").pop()!] = v[0];
      setErrors(flat);
      toast("error", r.error.message);
      return;
    }
    setErrors({});
    toast("success", successMessage);
    router.refresh();
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <FormFields fields={fields} values={values} errors={errors} onChange={(n, v) => setValues((s) => ({ ...s, [n]: v }))} />
      <div className="mt-8 flex justify-end">
        <button type="submit" disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60">
          {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Save className="size-4" aria-hidden="true" />} Save
        </button>
      </div>
    </form>
  );
}
