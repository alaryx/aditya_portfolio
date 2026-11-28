"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";

import CloudMedia from "@/components/ui/CloudMedia";

export type GalleryItem = {
  id: string;
  caption: string | null;
  altText: string | null;
  asset: { secureUrl: string; resourceType: "IMAGE" | "VIDEO" | "RAW"; width: number | null; height: number | null; altText: string | null };
};

/** Thumbnail grid + accessible lightbox (Esc closes, ←/→ navigate, focus returns to the thumbnail). */
export default function MediaGallery({ items, title }: { items: GalleryItem[]; title: string }) {
  const [index, setIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const open = (i: number) => {
    setIndex(i);
    dialogRef.current?.showModal();
  };
  const close = useCallback(() => {
    dialogRef.current?.close();
  }, []);
  const step = useCallback((d: number) => setIndex((i) => (i === null ? i : (i + d + items.length) % items.length)), [items.length]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => {
      setIndex((i) => {
        if (i !== null) triggerRefs.current[i]?.focus();
        return null;
      });
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    dialog.addEventListener("close", onClose);
    dialog.addEventListener("keydown", onKey);
    return () => {
      dialog.removeEventListener("close", onClose);
      dialog.removeEventListener("keydown", onKey);
    };
  }, [step]);

  const current = index !== null ? items[index] : null;

  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, i) => (
          <li key={item.id}>
            <button
              ref={(el) => {
                triggerRefs.current[i] = el;
              }}
              type="button"
              onClick={() => open(i)}
              className="group relative block aspect-[16/10] w-full overflow-hidden rounded-xl border border-border bg-elevated transition-colors hover:border-border-hover"
              aria-label={`Open ${item.asset.resourceType === "VIDEO" ? "video" : "image"} ${i + 1} of ${items.length}${item.caption ? `: ${item.caption}` : ""}`}
            >
              {item.asset.resourceType === "VIDEO" ? (
                <span className="grid size-full place-items-center bg-[radial-gradient(circle,#1b1e29,#0d0f16)]">
                  <span className="grid size-12 place-items-center rounded-full bg-white/90 text-background">
                    <Play className="size-5 translate-x-px" aria-hidden="true" />
                  </span>
                </span>
              ) : (
                <CloudMedia asset={item.asset} alt={item.altText} fill sizes="(min-width: 1024px) 33vw, 50vw" className="transition-transform duration-500 group-hover:scale-[1.03]" />
              )}
            </button>
            {item.caption ? <p className="mt-2 text-sm text-muted">{item.caption}</p> : null}
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        aria-label={`${title} media viewer`}
        className="m-auto max-h-[92vh] w-[min(92vw,1100px)] bg-transparent p-0 text-foreground backdrop:bg-black/85 backdrop:backdrop-blur-sm"
        onClick={(e) => e.target === dialogRef.current && close()}
      >
        {current ? (
          <div className="relative">
            <div className="overflow-hidden rounded-xl border border-border bg-background">
              <CloudMedia asset={current.asset} alt={current.altText} sizes="92vw" />
            </div>
            <div className="mt-3 flex items-center justify-between gap-4">
              <p className="text-sm text-muted">
                <span className="font-mono text-xs text-subtle">
                  {index! + 1}/{items.length}
                </span>{" "}
                {current.caption}
              </p>
              <div className="flex gap-2">
                {items.length > 1 ? (
                  <>
                    <button type="button" onClick={() => step(-1)} className="grid size-10 place-items-center rounded-lg border border-border bg-surface hover:border-border-hover" aria-label="Previous">
                      <ChevronLeft className="size-4" aria-hidden="true" />
                    </button>
                    <button type="button" onClick={() => step(1)} className="grid size-10 place-items-center rounded-lg border border-border bg-surface hover:border-border-hover" aria-label="Next">
                      <ChevronRight className="size-4" aria-hidden="true" />
                    </button>
                  </>
                ) : null}
                <button type="button" onClick={close} className="grid size-10 place-items-center rounded-lg border border-border bg-surface hover:border-border-hover" aria-label="Close viewer" autoFocus>
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
