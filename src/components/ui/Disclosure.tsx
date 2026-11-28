"use client";

import { useId, useState, type ReactNode } from "react";
import { Plus } from "lucide-react";

type DisclosureProps = {
  label: string;
  openLabel?: string;
  children: ReactNode;
  className?: string;
  defaultOpen?: boolean;
};

/** Accessible expand/collapse with a CSS height transition. */
export default function Disclosure({ label, openLabel, children, className = "", defaultOpen = false }: DisclosureProps) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();

  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="group inline-flex items-center gap-2.5 rounded-md py-1 font-mono text-xs tracking-[0.08em] text-muted uppercase transition-colors hover:text-foreground"
      >
        <span className="inline-flex size-6 items-center justify-center rounded-md border border-border transition-colors group-hover:border-border-hover">
          <Plus className={`size-3.5 transition-transform duration-300 ease-out-soft ${open ? "rotate-45" : ""}`} aria-hidden="true" />
        </span>
        {open ? (openLabel ?? label) : label}
      </button>
      <div
        id={id}
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-400 ease-out-soft ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
      >
        <div className="min-h-0 overflow-hidden">{children}</div>
      </div>
    </div>
  );
}
