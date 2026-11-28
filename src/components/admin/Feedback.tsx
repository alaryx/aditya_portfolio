"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";

/* ------------------------------------------------------------------ */
/* Toasts                                                              */
/* ------------------------------------------------------------------ */

type ToastKind = "success" | "error" | "info";
type Toast = { id: number; kind: ToastKind; message: string };

type ConfirmOptions = { title: string; body?: string; confirmLabel?: string; danger?: boolean };

type FeedbackContext = {
  toast: (kind: ToastKind, message: string) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
};

const Ctx = createContext<FeedbackContext | null>(null);

export function useFeedback() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useFeedback must be used inside <FeedbackProvider>");
  return ctx;
}

const ICONS = { success: CheckCircle2, error: XCircle, info: Info };
const TONES = {
  success: "border-emerald-400/30 text-emerald-100",
  error: "border-red-400/35 text-red-100",
  info: "border-border-hover text-foreground",
};

/** Toasts + an accessible confirmation dialog (native <dialog>, focus-trapped by the browser). */
export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [pending, setPending] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nextId = useRef(1);

  const toast = useCallback((kind: ToastKind, message: string) => {
    const id = nextId.current++;
    setToasts((t) => [...t, { id, kind, message }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "error" ? 7000 : 4000);
  }, []);

  const confirm = useCallback((options: ConfirmOptions) => {
    setPending(options);
    requestAnimationFrame(() => dialogRef.current?.showModal());
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const settle = (value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    dialogRef.current?.close();
  };

  return (
    <Ctx value={{ toast, confirm }}>
      {children}

      <div className="pointer-events-none fixed right-4 bottom-4 z-[80] flex w-[min(92vw,24rem)] flex-col gap-2" aria-live="polite" role="status">
        {toasts.map((t) => {
          const Icon = ICONS[t.kind];
          return (
            <div key={t.id} className={`palette-in pointer-events-auto flex items-start gap-3 rounded-lg border bg-elevated px-4 py-3 text-sm shadow-lg ${TONES[t.kind]}`}>
              <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p className="flex-1 leading-6">{t.message}</p>
              <button type="button" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} aria-label="Dismiss" className="text-subtle hover:text-foreground">
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>

      <dialog
        ref={dialogRef}
        onClose={() => {
          if (resolver.current) settle(false);
          setPending(null);
        }}
        className="m-auto w-[min(92vw,28rem)] rounded-xl border border-border-hover bg-surface p-0 text-foreground backdrop:bg-black/70"
        aria-labelledby="confirm-title"
      >
        {pending ? (
          <div className="p-6">
            <div className="flex items-start gap-3">
              {pending.danger ? <AlertTriangle className="mt-0.5 size-5 shrink-0 text-red-300" aria-hidden="true" /> : null}
              <div>
                <h2 id="confirm-title" className="text-lg font-semibold">
                  {pending.title}
                </h2>
                {pending.body ? <p className="mt-2 text-sm leading-6 text-muted">{pending.body}</p> : null}
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => settle(false)} className="h-10 rounded-lg border border-border px-4 text-sm font-semibold hover:border-border-hover" autoFocus>
                Cancel
              </button>
              <button
                type="button"
                onClick={() => settle(true)}
                className={`h-10 rounded-lg px-4 text-sm font-semibold text-white ${pending.danger ? "bg-red-500/90 hover:bg-red-500" : "bg-accent hover:bg-accent-hover"}`}
              >
                {pending.confirmLabel ?? "Confirm"}
              </button>
            </div>
          </div>
        ) : null}
      </dialog>
    </Ctx>
  );
}
