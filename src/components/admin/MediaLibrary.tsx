"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Loader2, Search, Trash2 } from "lucide-react";

import { adminFetch } from "@/components/admin/api";
import { useFeedback } from "@/components/admin/Feedback";
import { AssetThumb } from "@/components/admin/MediaPicker";
import Uploader, { type UploadedAsset } from "@/components/admin/Uploader";
import { formatBytes, formatDate } from "@/lib/format";

type LibraryAsset = UploadedAsset & {
  cloudinaryPublicId: string;
  projectMedia: { project: { id: string; title: string } }[];
  _count: { profileImageFor: number; resumeFor: number; certifications: number; achievements: number; experienceMedia: number };
};

export default function MediaLibrary({ cloudinaryReady }: { cloudinaryReady: boolean }) {
  const { toast, confirm } = useFeedback();
  const [items, setItems] = useState<LibraryAsset[] | null>(null);
  const [type, setType] = useState("");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<LibraryAsset | null>(null);
  const [alt, setAlt] = useState("");
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    const sp = new URLSearchParams({ pageSize: "100" });
    if (type) sp.set("type", type);
    if (q.trim()) sp.set("q", q.trim());
    const r = await adminFetch<{ items: LibraryAsset[] }>(`/api/admin/media?${sp}`);
    if (r.ok) setItems(r.data.items);
    else toast("error", r.error.message);
  }, [type, q, toast]);

  useEffect(() => {
    const t = window.setTimeout(load, 150);
    return () => window.clearTimeout(t);
  }, [load]);

  const select = (a: LibraryAsset) => {
    setSelected(a);
    setAlt(a.altText ?? "");
  };

  const usage = (a: LibraryAsset) => {
    const parts = a.projectMedia.map((p) => p.project.title);
    const c = a._count;
    if (c.profileImageFor) parts.push("Profile image");
    if (c.resumeFor) parts.push("Resume");
    if (c.certifications) parts.push(`${c.certifications} certification(s)`);
    if (c.achievements) parts.push(`${c.achievements} achievement(s)`);
    if (c.experienceMedia) parts.push(`${c.experienceMedia} experience(s)`);
    return parts;
  };

  const saveAlt = async () => {
    if (!selected) return;
    const r = await adminFetch<UploadedAsset>(`/api/admin/media/${selected.id}`, { method: "PATCH", body: { altText: alt } });
    if (!r.ok) return toast("error", r.error.message);
    toast("success", "Alt text saved.");
    void load();
  };

  const remove = async (a: LibraryAsset) => {
    const used = usage(a);
    if (used.length) {
      toast("error", `Still used by: ${used.join(", ")}. Remove it there first.`);
      return;
    }
    const ok = await confirm({ title: "Delete this file?", body: "It will be removed from Cloudinary and the library. This cannot be undone.", confirmLabel: "Delete file", danger: true });
    if (!ok) return;
    const r = await adminFetch(`/api/admin/media/${a.id}`, { method: "DELETE" });
    if (!r.ok) return toast("error", r.error.message);
    toast("success", "File deleted.");
    setSelected(null);
    void load();
  };

  return (
    <div>
      {cloudinaryReady ? (
        <Uploader kinds={["image", "video", "raw"]} onUploaded={() => (toast("success", "Uploaded."), void load())} />
      ) : (
        <div className="rounded-xl border border-amber-400/25 bg-amber-400/[0.05] p-5 text-sm leading-6 text-amber-100">
          <p className="font-semibold">Cloudinary isn&apos;t configured.</p>
          <p className="mt-1 text-amber-100/80">
            Set <code className="font-mono">CLOUDINARY_CLOUD_NAME</code>, <code className="font-mono">CLOUDINARY_API_KEY</code> and <code className="font-mono">CLOUDINARY_API_SECRET</code> in the server environment, then restart. Uploads are disabled until then; existing records still display.
          </p>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <select aria-label="File type" value={type} onChange={(e) => setType(e.target.value)} className="h-9 rounded-lg border border-border bg-background px-2.5 text-sm">
          <option value="">All types</option>
          <option value="IMAGE">Images</option>
          <option value="VIDEO">Videos</option>
          <option value="RAW">PDFs</option>
        </select>
        <label className="relative">
          <span className="sr-only">Search files</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-subtle" aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search filename or alt text" className="h-9 w-64 rounded-lg border border-border bg-background pr-3 pl-8 text-sm focus:border-accent focus:outline-none" />
        </label>
        <p className="ml-auto font-mono text-xs text-subtle">{items ? `${items.length} files` : ""}</p>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div>
          {items === null ? (
            <p className="flex items-center gap-2 text-sm text-muted">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Loading…
            </p>
          ) : items.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border px-6 py-14 text-center text-sm text-muted">No files yet.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {items.map((a) => (
                <li key={a.id}>
                  <button type="button" onClick={() => select(a)} className={`block w-full overflow-hidden rounded-lg border text-left transition-colors ${selected?.id === a.id ? "border-accent" : "border-border hover:border-border-hover"}`}>
                    <span className="block aspect-[4/3]">
                      <AssetThumb asset={a} />
                    </span>
                    <span className="block px-2.5 py-2">
                      <span className="block truncate text-xs">{a.originalFilename ?? a.cloudinaryPublicId}</span>
                      <span className="font-mono text-[10px] text-subtle">
                        {a.format?.toUpperCase()} · {formatBytes(a.bytes)}
                        {usage(a).length ? " · in use" : ""}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="rounded-xl border border-border p-5 lg:sticky lg:top-20 lg:self-start" aria-label="File details">
          {selected ? (
            <div className="space-y-4 text-sm">
              <div className="aspect-[4/3] overflow-hidden rounded-lg border border-border">
                <AssetThumb asset={selected} />
              </div>
              <dl className="grid grid-cols-[6rem_1fr] gap-y-1.5 text-xs">
                <dt className="text-subtle">Type</dt>
                <dd>{selected.resourceType.toLowerCase()} / {selected.format}</dd>
                {selected.width ? (
                  <>
                    <dt className="text-subtle">Dimensions</dt>
                    <dd>
                      {selected.width} × {selected.height}
                    </dd>
                  </>
                ) : null}
                <dt className="text-subtle">Size</dt>
                <dd>{formatBytes(selected.bytes)}</dd>
                <dt className="text-subtle">Uploaded</dt>
                <dd>{formatDate(selected.createdAt)}</dd>
                <dt className="text-subtle">Used by</dt>
                <dd>{usage(selected).join(", ") || "Not used"}</dd>
              </dl>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(selected.secureUrl);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1500);
                }}
                className="flex w-full items-center gap-2 rounded-lg border border-border px-3 py-2 text-left font-mono text-[11px] text-muted hover:border-border-hover"
              >
                {copied ? <Check className="size-3.5 text-emerald-300" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
                <span className="truncate">{selected.secureUrl}</span>
              </button>
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-medium">Alt text</span>
                <textarea value={alt} onChange={(e) => setAlt(e.target.value)} rows={2} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:border-accent focus:outline-none" />
              </label>
              <div className="flex gap-2">
                <button type="button" onClick={saveAlt} className="h-9 flex-1 rounded-lg bg-accent text-sm font-semibold text-white hover:bg-accent-hover">
                  Save alt text
                </button>
                <button type="button" onClick={() => remove(selected)} aria-label="Delete file" className="grid size-9 place-items-center rounded-lg border border-red-400/30 text-red-300 hover:bg-red-400/10">
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted">Select a file to see details, usage and alt text.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
