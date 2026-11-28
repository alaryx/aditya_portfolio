"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Loader2, Plus, Save, Star, Trash2, X } from "lucide-react";

import { adminFetch } from "@/components/admin/api";
import { useFeedback } from "@/components/admin/Feedback";
import { IconBtn } from "@/components/admin/fields";
import { AssetThumb } from "@/components/admin/MediaPicker";
import Uploader, { type UploadedAsset } from "@/components/admin/Uploader";
import { formatBytes } from "@/lib/format";

export type MediaItem = {
  assetId: string;
  mediaType: "THUMBNAIL" | "HERO" | "GALLERY";
  altText: string;
  caption: string;
  isFeatured: boolean;
  asset: Pick<UploadedAsset, "secureUrl" | "resourceType" | "altText" | "bytes" | "originalFilename" | "width" | "height">;
};

/**
 * Gallery management for one project: upload or pick assets, set thumbnail /
 * hero / gallery role, alt text, captions, featured image and order. Saved in
 * one transaction; unlinking never deletes the underlying Cloudinary asset.
 */
export default function ProjectMediaManager({ projectId, initial }: { projectId: string; initial: MediaItem[] }) {
  const router = useRouter();
  const { toast } = useFeedback();
  const [items, setItems] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [library, setLibrary] = useState<UploadedAsset[] | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const update = (next: MediaItem[]) => {
    setItems(next);
    setDirty(true);
  };
  const patch = (i: number, p: Partial<MediaItem>) => update(items.map((it, j) => (j === i ? { ...it, ...p } : it)));
  const move = (i: number, d: number) => {
    const next = [...items];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x);
    update(next);
  };

  const add = (asset: UploadedAsset) => {
    if (items.some((i) => i.assetId === asset.id)) {
      toast("info", "That asset is already attached.");
      return;
    }
    update([
      ...items,
      {
        assetId: asset.id,
        mediaType: items.length === 0 ? "THUMBNAIL" : "GALLERY",
        altText: asset.altText ?? "",
        caption: "",
        isFeatured: items.length === 0,
        asset,
      },
    ]);
    dialogRef.current?.close();
  };

  const openLibrary = async () => {
    dialogRef.current?.showModal();
    setLibrary(null);
    const r = await adminFetch<{ items: UploadedAsset[] }>("/api/admin/media?pageSize=60");
    setLibrary(r.ok ? r.data.items.filter((a) => a.resourceType !== "RAW") : []);
  };

  const save = async () => {
    const missingAlt = items.find((i) => i.asset.resourceType === "IMAGE" && !i.altText.trim());
    if (missingAlt) {
      toast("error", "Every image needs alt text before saving.");
      return;
    }
    setSaving(true);
    const r = await adminFetch(`/api/admin/project-media/${projectId}`, {
      method: "PUT",
      body: { items: items.map(({ assetId, mediaType, altText, caption, isFeatured }) => ({ assetId, mediaType, altText, caption, isFeatured })) },
    });
    setSaving(false);
    if (!r.ok) return toast("error", r.error.message);
    setDirty(false);
    toast("success", "Media saved.");
    router.refresh();
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          The first thumbnail or hero becomes the card image. Gallery items appear in the case study. Without media, the illustrative mockup is used.
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={openLibrary} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:border-border-hover">
            <Plus className="size-4" aria-hidden="true" /> Add media
          </button>
          <button type="button" onClick={save} disabled={!dirty || saving} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-40">
            {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Save className="size-4" aria-hidden="true" />} Save media
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mt-4">
          <Uploader kinds={["image", "video"]} onUploaded={add} />
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.map((it, i) => (
            <li key={it.assetId} className="grid gap-3 rounded-xl border border-border p-3 sm:grid-cols-[7rem_1fr_auto]">
              <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-border">
                <AssetThumb asset={it.asset} />
                {it.isFeatured ? <Star className="absolute top-1.5 left-1.5 size-4 fill-accent text-accent" aria-label="Featured" /> : null}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <select aria-label="Role" value={it.mediaType} onChange={(e) => patch(i, { mediaType: e.target.value as MediaItem["mediaType"] })} className="h-9 rounded-lg border border-border bg-background px-2.5 text-sm">
                  <option value="THUMBNAIL">Thumbnail (cards)</option>
                  <option value="HERO">Hero (case study top)</option>
                  <option value="GALLERY">Gallery</option>
                </select>
                <p className="truncate self-center font-mono text-[11px] text-subtle">
                  {it.asset.originalFilename ?? "asset"} · {formatBytes(it.asset.bytes)}
                </p>
                <input aria-label="Alt text" value={it.altText} placeholder={it.asset.resourceType === "IMAGE" ? "Alt text (required)" : "Description"} onChange={(e) => patch(i, { altText: e.target.value })} className="h-9 rounded-lg border border-border bg-background px-3 text-sm sm:col-span-2" />
                <input aria-label="Caption" value={it.caption} placeholder="Caption (optional)" onChange={(e) => patch(i, { caption: e.target.value })} className="h-9 rounded-lg border border-border bg-background px-3 text-sm sm:col-span-2" />
              </div>
              <div className="flex gap-1.5 sm:flex-col">
                <IconBtn label="Make featured" onClick={() => update(items.map((x, j) => ({ ...x, isFeatured: j === i })))}>
                  <Star className="size-3.5" />
                </IconBtn>
                <IconBtn label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                  <ArrowUp className="size-3.5" />
                </IconBtn>
                <IconBtn label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)}>
                  <ArrowDown className="size-3.5" />
                </IconBtn>
                <IconBtn label="Unlink from project" onClick={() => update(items.filter((_, j) => j !== i))} danger>
                  <Trash2 className="size-3.5" />
                </IconBtn>
              </div>
            </li>
          ))}
        </ul>
      )}
      {dirty ? <p className="mt-3 text-xs text-amber-200">Unsaved media changes.</p> : null}

      <dialog ref={dialogRef} className="m-auto w-[min(94vw,46rem)] rounded-xl border border-border-hover bg-surface p-0 text-foreground backdrop:bg-black/70" aria-label="Add media">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <p className="font-semibold">Add images or video</p>
          <button type="button" onClick={() => dialogRef.current?.close()} aria-label="Close" className="grid size-8 place-items-center rounded-md hover:bg-elevated">
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-5">
          <Uploader kinds={["image", "video"]} onUploaded={add} compact />
          <div className="mt-5">
            {library === null ? (
              <p className="flex items-center gap-2 text-sm text-muted">
                <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Loading library…
              </p>
            ) : library.length === 0 ? (
              <p className="text-sm text-subtle">The media library is empty.</p>
            ) : (
              <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {library.map((a) => (
                  <li key={a.id}>
                    <button type="button" onClick={() => add(a)} className="block w-full overflow-hidden rounded-lg border border-border text-left hover:border-accent">
                      <span className="block aspect-square">
                        <AssetThumb asset={a} />
                      </span>
                      <span className="block truncate px-2 py-1.5 text-[11px] text-muted">{a.originalFilename ?? a.id}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}
