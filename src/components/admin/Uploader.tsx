"use client";

import { useRef, useState } from "react";
import { AlertCircle, Loader2, UploadCloud } from "lucide-react";

import { adminFetch } from "@/components/admin/api";
import { checkFile, extensionOf, kindForFile, UPLOAD_RULES, type UploadKind } from "@/lib/upload-rules";

export type UploadedAsset = {
  id: string;
  secureUrl: string;
  resourceType: "IMAGE" | "VIDEO" | "RAW";
  width: number | null;
  height: number | null;
  bytes: number;
  format: string | null;
  originalFilename: string | null;
  altText: string | null;
  createdAt: string;
};

type Signature = { uploadUrl: string; apiKey: string; timestamp: number; signature: string; folder: string; allowed_formats: string };

type CloudinaryResponse = {
  public_id: string;
  version: number;
  signature: string;
  resource_type: "image" | "video" | "raw";
  format?: string;
  width?: number;
  height?: number;
  bytes: number;
  secure_url: string;
  original_filename?: string;
  error?: { message: string };
};

/** Uploads straight to Cloudinary with XHR so progress can be shown. */
function uploadWithProgress(url: string, form: FormData, onProgress: (pct: number) => void) {
  return new Promise<CloudinaryResponse>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText) as CloudinaryResponse;
        if (xhr.status >= 200 && xhr.status < 300) resolve(json);
        else reject(new Error(json.error?.message ?? `Upload failed (${xhr.status}).`));
      } catch {
        reject(new Error("Unexpected response from Cloudinary."));
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload."));
    xhr.send(form);
  });
}

/**
 * Secure upload flow:
 * 1. validate locally → 2. ask our API for a signature (admin-only)
 * → 3. upload directly to Cloudinary → 4. register the signed response with our API.
 */
export default function Uploader({ kinds, onUploaded, compact }: { kinds: UploadKind[]; onUploaded: (asset: UploadedAsset) => void; compact?: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const accept = kinds.map((k) => UPLOAD_RULES[k].accept).join(",");

  async function handle(file: File) {
    setError(null);
    const kind = kindForFile(file);
    if (!kind || !kinds.includes(kind)) {
      setError(`Unsupported file. Allowed: ${kinds.flatMap((k) => UPLOAD_RULES[k].formats).join(", ")}.`);
      return;
    }
    const problem = checkFile(file, kind);
    if (problem) return setError(problem);

    setProgress(0);
    const sig = await adminFetch<Signature>("/api/admin/media/signature", { method: "POST", body: { kind, bytes: file.size, format: extensionOf(file.name) } });
    if (!sig.ok) {
      setProgress(null);
      return setError(sig.error.message);
    }

    const form = new FormData();
    form.append("file", file);
    form.append("api_key", sig.data.apiKey);
    form.append("timestamp", String(sig.data.timestamp));
    form.append("signature", sig.data.signature);
    form.append("folder", sig.data.folder);
    form.append("allowed_formats", sig.data.allowed_formats);

    try {
      const up = await uploadWithProgress(sig.data.uploadUrl, form, setProgress);
      const reg = await adminFetch<UploadedAsset>("/api/admin/media", {
        method: "POST",
        body: {
          publicId: up.public_id,
          version: up.version,
          signature: up.signature,
          resourceType: up.resource_type,
          format: up.format ?? extensionOf(file.name),
          width: up.width,
          height: up.height,
          bytes: up.bytes,
          secureUrl: up.secure_url,
          originalFilename: file.name,
        },
      });
      if (!reg.ok) throw new Error(reg.error.message);
      onUploaded(reg.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setProgress(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files[0];
          if (file) void handle(file);
        }}
        className={`flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-center transition-colors ${compact ? "p-4" : "p-8"} ${dragging ? "border-accent bg-accent-soft/40" : "border-border-hover"}`}
      >
        {progress !== null ? (
          <div className="w-full max-w-xs" role="status" aria-live="polite">
            <p className="flex items-center justify-center gap-2 text-sm text-muted">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Uploading… {progress}%
            </p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-border" aria-hidden="true">
              <div className="h-full bg-accent transition-[width]" style={{ width: `${progress}%` }} />
            </div>
          </div>
        ) : (
          <>
            <UploadCloud className="size-6 text-subtle" aria-hidden="true" />
            <p className="text-sm text-muted">
              Drag a file here or{" "}
              <button type="button" onClick={() => inputRef.current?.click()} className="font-semibold text-accent hover:underline">
                browse
              </button>
            </p>
            <p className="font-mono text-[11px] text-subtle">
              {kinds.map((k) => `${UPLOAD_RULES[k].label} ≤ ${Math.round(UPLOAD_RULES[k].maxBytes / 1024 / 1024)}MB`).join(" · ")}
            </p>
          </>
        )}
        <input ref={inputRef} type="file" accept={accept} className="sr-only" aria-label="Choose file to upload" onChange={(e) => e.target.files?.[0] && handle(e.target.files[0])} />
      </div>
      {error ? (
        <p className="mt-2 flex items-start gap-2 text-xs leading-5 text-red-300" role="alert">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" /> {error}
        </p>
      ) : null}
    </div>
  );
}
