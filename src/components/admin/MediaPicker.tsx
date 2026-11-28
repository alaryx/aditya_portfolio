"use client";

import { useEffect, useRef, useState } from "react";
import { FileText, Film, ImageIcon, Loader2, X } from "lucide-react";

import { adminFetch } from "@/components/admin/api";
import Uploader, { type UploadedAsset } from "@/components/admin/Uploader";
import { formatBytes } from "@/lib/format";
import { optimisedImageUrl } from "@/lib/media-url";
import type { UploadKind } from "@/lib/upload-rules";

const TYPE: Record<UploadKind, "IMAGE" | "VIDEO" | "RAW"> = { image: "IMAGE", video: "VIDEO", raw: "RAW" };

export function AssetThumb({ asset, className = "" }: { asset: Pick<UploadedAsset, "secureUrl" | "resourceType" | "altText">; className?: string }) {
  if (asset.resourceType === "IMAGE") {
    // eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail; next/image adds nothing here
    return <img src={optimisedImageUrl(asset.secureUrl, 320)} alt={asset.altText ?? ""} className={`size-full object-cover ${className}`} loading="lazy" />;
  }
  const Icon = asset.resourceType === "VIDEO" ? Film : FileText;
  return (
    <span className={`grid size-full place-items-center bg-elevated text-subtle ${className}`}>
      <Icon className="size-6" aria-hidden="true" />
    </span>
  );
}

/** Choose an existing Cloudinary asset or upload a new one. Value = MediaAsset id. */
export default function MediaPicker({ kind, value, onChange }: { kind: UploadKind; value: string | null; onChange: (id: string | null) => void }) {
  const [current, setCurrent] = useState<UploadedAsset | null>(null);
  const [library, setLibrary] = useState<UploadedAsset[] | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!value) return;
    let alive = true;
    adminFetch<UploadedAsset>(`/api/admin/media/${value}`).then((r) => alive && r.ok && setCurrent(r.data));
    return () => {
      alive = false;
    };
  }, [value]);

  const shown = value ? current : null;

  const openLibrary = async () => {
    dialogRef.current?.showModal();
    setLibrary(null);
    const r = await adminFetch<{ items: UploadedAsset[] }>(`/api/admin/media?type=${TYPE[kind]}&pageSize=60`);
    setLibrary(r.ok ? r.data.items : []);
  };

  const choose = (asset: UploadedAsset) => {
    setCurrent(asset);
    onChange(asset.id);
    dialogRef.current?.close();
  };

  return (
    <div>
      {shown ? (
        <div className="flex items-center gap-3 rounded-lg border border-border p-2.5">
          <span className="block size-14 shrink-0 overflow-hidden rounded-md border border-border">
            <AssetThumb asset={shown} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm">{shown.originalFilename ?? "Uploaded asset"}</span>
            <span className="font-mono text-[11px] text-subtle">
              {shown.format?.toUpperCase()} · {formatBytes(shown.bytes)}
            </span>
          </span>
          <button type="button" onClick={openLibrary} className="h-8 rounded-md border border-border px-2.5 text-xs hover:border-border-hover">
            Replace
          </button>
          <button
            type="button"
            aria-label="Remove"
            onClick={() => {
              setCurrent(null);
              onChange(null);
            }}
            className="grid size-8 place-items-center rounded-md border border-border text-muted hover:text-red-300"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <button type="button" onClick={openLibrary} className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-border-hover text-sm text-muted hover:text-foreground">
          <ImageIcon className="size-4" aria-hidden="true" /> Choose or upload {kind === "raw" ? "a PDF" : `an ${kind}`}
        </button>
      )}

      <dialog ref={dialogRef} className="m-auto w-[min(94vw,46rem)] rounded-xl border border-border-hover bg-surface p-0 text-foreground backdrop:bg-black/70" aria-label="Media library">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <p className="font-semibold">Select {kind === "raw" ? "PDF" : kind}</p>
          <button type="button" onClick={() => dialogRef.current?.close()} aria-label="Close" className="grid size-8 place-items-center rounded-md hover:bg-elevated">
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-5">
          <Uploader kinds={[kind]} onUploaded={choose} compact />
          <div className="mt-5">
            {library === null ? (
              <p className="flex items-center gap-2 text-sm text-muted">
                <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Loading library…
              </p>
            ) : library.length === 0 ? (
              <p className="text-sm text-subtle">No {kind === "raw" ? "PDFs" : `${kind}s`} uploaded yet.</p>
            ) : (
              <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {library.map((a) => (
                  <li key={a.id}>
                    <button type="button" onClick={() => choose(a)} className={`block w-full overflow-hidden rounded-lg border text-left transition-colors hover:border-accent ${a.id === value ? "border-accent" : "border-border"}`}>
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
