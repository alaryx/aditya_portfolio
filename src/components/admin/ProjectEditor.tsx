"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ExternalLink, Eye, Loader2, Save, Trash2 } from "lucide-react";

import { adminFetch, fieldErrors } from "@/components/admin/api";
import ArchitectureEditor from "@/components/admin/ArchitectureEditor";
import { useFeedback } from "@/components/admin/Feedback";
import { FormFields, type FieldDef, type Values } from "@/components/admin/fields";
import ProjectMediaManager, { type MediaItem } from "@/components/admin/ProjectMediaManager";
import type { RelationOptions } from "@/components/admin/resource-config";
import ProjectCard from "@/components/ui/ProjectCard";
import type { ProjectCardData } from "@/lib/services/public";
import type { Architecture } from "@/lib/validations";

const TABS = ["Basics", "Case study", "Architecture", "Relations", "Media", "SEO & publishing"] as const;
type Tab = (typeof TABS)[number];

const PREVIEW_KEYS = [
  { value: "signbridge", label: "SignBridge mockup" },
  { value: "inchi-indi", label: "Inchi & Indi mockup" },
  { value: "mayaverse", label: "Mayaverse mockup" },
  { value: "studio", label: "Studio mockup" },
  { value: "c2c", label: "C2C dashboard mockup" },
];

const fieldsFor = (tab: Tab, o: RelationOptions): FieldDef[] => {
  switch (tab) {
    case "Basics":
      return [
        { name: "title", label: "Title", type: "text", required: true },
        { name: "slug", label: "Slug", type: "slug", from: "title", required: true },
        { name: "category", label: "Category", type: "text", required: true, help: "Used for the category filter, e.g. Commerce." },
        { name: "role", label: "My role", type: "text" },
        { name: "shortDescription", label: "Short description", type: "textarea", rows: 2, required: true, wide: true, help: "One sentence for cards and search results." },
        { name: "fullDescription", label: "Overview", type: "textarea", rows: 6, required: true, wide: true },
        { name: "startDate", label: "Start", type: "month" },
        { name: "endDate", label: "End", type: "month" },
        { name: "githubUrl", label: "GitHub repository", type: "url", help: "Only a real, public URL." },
        { name: "liveUrl", label: "Live website", type: "url", help: "Only a real, public URL." },
      ];
    case "Case study":
      return [
        { name: "problemStatement", label: "Problem", type: "textarea", rows: 4 },
        { name: "proposedSolution", label: "Solution", type: "textarea", rows: 4 },
        { name: "keyFeatures", label: "Key features", type: "list" },
        { name: "contributions", label: "Technical implementation — what I built", type: "list" },
        { name: "technicalChallenges", label: "Challenges", type: "list" },
        { name: "engineeringDecisions", label: "Engineering decisions", type: "list" },
        { name: "learnings", label: "Learnings", type: "list" },
        { name: "csConcepts", label: "CS concepts (only where genuinely applicable)", type: "list" },
      ];
    case "Relations":
      return [
        { name: "skillIds", label: "Technologies", type: "multiselect", options: o.skills },
        { name: "experienceIds", label: "Built during (experience)", type: "multiselect", options: o.experiences },
      ];
    case "SEO & publishing":
      return [
        {
          name: "status",
          label: "Status",
          type: "select",
          options: [
            { value: "DRAFT", label: "Draft — private" },
            { value: "PUBLISHED", label: "Published — public" },
            { value: "ARCHIVED", label: "Archived — public, listed as archive" },
          ],
        },
        { name: "displayOrder", label: "Display order", type: "number" },
        { name: "featured", label: "Featured", type: "checkbox", help: "Shown on the home page and first on /projects." },
        { name: "accentColor", label: "Accent colour", type: "color" },
        { name: "previewKey", label: "Illustrative mockup (when no media)", type: "select", options: PREVIEW_KEYS, allowEmpty: "None" },
        { name: "seoTitle", label: "SEO title", type: "text", help: "≤ 70 characters. Defaults to the title.", wide: true },
        { name: "seoDescription", label: "SEO description", type: "textarea", rows: 2, help: "≤ 170 characters. Defaults to the short description.", wide: true },
      ];
    default:
      return [];
  }
};

/** Which tab owns each field, so validation errors can point to the right tab. */
const TAB_OF: Record<string, Tab> = {};
for (const t of TABS) for (const f of fieldsFor(t, { skills: [], projects: [], experiences: [], categories: [] })) TAB_OF[f.name] = t;
TAB_OF.architecture = "Architecture";

export default function ProjectEditor({
  projectId,
  initial,
  options,
  media,
}: {
  projectId: string | null;
  initial: Values;
  options: RelationOptions;
  media: MediaItem[];
}) {
  const router = useRouter();
  const { toast, confirm } = useFeedback();
  const [tab, setTab] = useState<Tab>("Basics");
  const [values, setValues] = useState<Values>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [slugTouched, setSlugTouched] = useState(Boolean(projectId));
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const set = (name: string, v: unknown) => {
    setValues((s) => ({ ...s, [name]: v }));
    setDirty(true);
  };

  const save = async () => {
    setSaving(true);
    const r = await adminFetch<{ id: string }>(projectId ? `/api/admin/projects/${projectId}` : "/api/admin/projects", {
      method: projectId ? "PATCH" : "POST",
      body: values,
    });
    setSaving(false);
    if (!r.ok) {
      const fe = fieldErrors(r.error.fields);
      setErrors(fe);
      const first = Object.keys(fe)[0];
      if (first && TAB_OF[first]) setTab(TAB_OF[first]);
      toast("error", r.error.message);
      return;
    }
    setErrors({});
    setDirty(false);
    toast("success", values.status === "DRAFT" ? "Draft saved (not public)." : "Saved — public pages are updated.");
    if (!projectId) router.replace(`/admin/projects/${r.data.id}/edit`);
    else router.refresh();
  };

  const remove = async () => {
    if (!projectId) return;
    const ok = await confirm({
      title: `Delete “${String(values.title)}”?`,
      body: "The project, its technology links and gallery links are removed. Uploaded files stay in the media library. This cannot be undone.",
      confirmLabel: "Delete project",
      danger: true,
    });
    if (!ok) return;
    const r = await adminFetch(`/api/admin/projects/${projectId}`, { method: "DELETE" });
    if (!r.ok) return toast("error", r.error.message);
    toast("success", "Project deleted.");
    router.replace("/admin/projects");
    router.refresh();
  };

  /** The real public card, rendered from unsaved form state. */
  const preview: ProjectCardData = useMemo(() => {
    const skillIds = (values.skillIds as string[]) ?? [];
    const thumb = media.find((m) => m.mediaType !== "GALLERY" && m.asset.resourceType !== "RAW");
    return {
      id: projectId ?? "new",
      slug: String(values.slug || "preview"),
      title: String(values.title || "Untitled project"),
      category: String(values.category || "Category"),
      shortDescription: String(values.shortDescription || "Short description appears here."),
      featured: Boolean(values.featured),
      status: (values.status as ProjectCardData["status"]) ?? "DRAFT",
      displayOrder: Number(values.displayOrder ?? 0),
      accentColor: (values.accentColor as string) || null,
      previewKey: (values.previewKey as string) || null,
      role: (values.role as string) || null,
      startDate: null,
      endDate: null,
      createdAt: new Date(0),
      updatedAt: new Date(0),
      githubUrl: null,
      liveUrl: null,
      skills: options.skills.filter((s) => skillIds.includes(s.value)).map((s) => ({ skill: { name: s.label, slug: s.value } })),
      media: thumb ? [{ altText: thumb.altText, asset: { ...thumb.asset, width: thumb.asset.width ?? null, height: thumb.asset.height ?? null } }] : [],
    };
  }, [values, options.skills, media, projectId]);

  const status = String(values.status);

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="min-w-0">
        <div className="sticky top-16 z-20 -mx-1 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-background/90 px-1 py-3 backdrop-blur">
          <div role="tablist" aria-label="Editor sections" className="flex flex-wrap gap-1">
            {TABS.map((t) => {
              const hasError = Object.keys(errors).some((k) => TAB_OF[k] === t);
              return (
                <button
                  key={t}
                  role="tab"
                  type="button"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                  disabled={t === "Media" && !projectId}
                  title={t === "Media" && !projectId ? "Save the project first" : undefined}
                  className={`relative rounded-md px-3 py-1.5 text-sm transition-colors disabled:opacity-40 ${tab === t ? "bg-surface text-foreground" : "text-muted hover:text-foreground"}`}
                >
                  {t}
                  {hasError ? <span className="absolute top-1 right-1 size-1.5 rounded-full bg-red-400" aria-label="has errors" /> : null}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            {dirty ? <span className="font-mono text-[11px] text-amber-200">unsaved</span> : null}
            {projectId && status !== "DRAFT" ? (
              <a href={`/projects/${String(values.slug)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:border-border-hover">
                <ExternalLink className="size-3.5" aria-hidden="true" /> View
              </a>
            ) : null}
            <button type="button" onClick={save} disabled={saving} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60">
              {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Save className="size-4" aria-hidden="true" />}
              {projectId ? "Save" : "Create project"}
            </button>
          </div>
        </div>

        <div role="tabpanel" aria-label={tab}>
          {tab === "Architecture" ? (
            <ArchitectureEditor value={(values.architecture as Architecture | null) ?? null} onChange={(v) => set("architecture", v)} title={String(values.title ?? "")} error={errors.architecture} />
          ) : tab === "Media" && projectId ? (
            <ProjectMediaManager projectId={projectId} initial={media} />
          ) : (
            <FormFields fields={fieldsFor(tab, options)} values={values} errors={errors} onChange={set} slugTouched={slugTouched} onSlugTouched={() => setSlugTouched(true)} />
          )}
        </div>

        {projectId ? (
          <div className="mt-14 flex items-center justify-between rounded-xl border border-red-400/20 p-4">
            <div>
              <p className="text-sm font-semibold">Delete project</p>
              <p className="text-xs text-muted">Removes the record; media files stay in the library.</p>
            </div>
            <button type="button" onClick={remove} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-400/30 px-3 text-sm text-red-300 hover:bg-red-400/10">
              <Trash2 className="size-4" aria-hidden="true" /> Delete
            </button>
          </div>
        ) : null}
      </div>

      <aside className="xl:sticky xl:top-20 xl:self-start" aria-label="Live preview">
        <p className="mb-3 flex items-center gap-2 font-mono text-[10px] tracking-[0.14em] text-subtle uppercase">
          <Eye className="size-3.5" aria-hidden="true" /> Live preview · {status.toLowerCase()}
        </p>
        <div className="pointer-events-none">
          <ProjectCard project={preview} maxTags={5} />
        </div>
        <div className="mt-4 rounded-xl border border-border p-4">
          <p className="font-mono text-[10px] tracking-[0.14em] text-subtle uppercase">Case-study sections</p>
          <ul className="mt-3 space-y-1.5 text-sm">
            {[
              ["Problem & solution", values.problemStatement || values.proposedSolution],
              ["Architecture", values.architecture],
              ["Key features", (values.keyFeatures as string[])?.length],
              ["Implementation", (values.contributions as string[])?.length],
              ["Challenges", (values.technicalChallenges as string[])?.length],
              ["Decisions", (values.engineeringDecisions as string[])?.length],
              ["Learnings", (values.learnings as string[])?.length],
              ["Gallery", media.some((m) => m.mediaType === "GALLERY")],
            ].map(([label, on]) => (
              <li key={String(label)} className={`flex items-center gap-2 ${on ? "text-foreground" : "text-subtle"}`}>
                <span className={`size-1.5 rounded-full ${on ? "bg-accent" : "bg-border-hover"}`} aria-hidden="true" />
                {String(label)}
                <span className="sr-only">{on ? "included" : "hidden (empty)"}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-subtle">Empty sections are hidden on the public page.</p>
        </div>
      </aside>
    </div>
  );
}
