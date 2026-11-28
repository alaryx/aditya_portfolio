"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Plus, Search, Trash2 } from "lucide-react";

import MediaPicker from "@/components/admin/MediaPicker";
import { slugify } from "@/lib/slug";

/* ------------------------------------------------------------------ */
/* Field definitions — one schema drives every CMS form                */
/* ------------------------------------------------------------------ */

type Base = { name: string; label: string; help?: string; wide?: boolean; required?: boolean };
export type Option = { value: string; label: string; group?: string };

export type FieldDef =
  | (Base & { type: "text" | "url" | "email"; placeholder?: string })
  | (Base & { type: "color" })
  | (Base & { type: "textarea"; rows?: number; placeholder?: string })
  | (Base & { type: "slug"; from: string })
  | (Base & { type: "month" })
  | (Base & { type: "number" })
  | (Base & { type: "checkbox" })
  | (Base & { type: "select"; options: Option[]; allowEmpty?: string })
  | (Base & { type: "list"; placeholder?: string })
  | (Base & { type: "pairs"; keys: [string, string]; labels: [string, string] })
  | (Base & { type: "multiselect"; options: Option[] })
  | (Base & { type: "media"; kind: "image" | "video" | "raw" });

export type Values = Record<string, unknown>;

const inputCls =
  "w-full rounded-lg border bg-background px-3.5 text-sm text-foreground placeholder:text-subtle transition-colors focus:border-accent focus:outline-none focus-visible:outline-none";

function Shell({ field, error, children, htmlFor }: { field: FieldDef; error?: string; children: ReactNode; htmlFor?: string }) {
  const Tag = htmlFor ? "label" : "div";
  return (
    <div className={field.wide ? "sm:col-span-2" : undefined}>
      <Tag {...(htmlFor ? { htmlFor } : {})} className="mb-1.5 block text-[13px] font-medium text-foreground">
        {field.label}
        {field.required ? <span className="text-accent"> *</span> : null}
      </Tag>
      {children}
      {error ? (
        <p className="mt-1.5 text-xs text-red-300" role="alert">
          {error}
        </p>
      ) : field.help ? (
        <p className="mt-1.5 text-xs leading-5 text-subtle">{field.help}</p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Composite editors                                                   */
/* ------------------------------------------------------------------ */

function ListEditor({ id, value, onChange, placeholder }: { id: string; value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [draft, setDraft] = useState("");
  const move = (i: number, d: number) => {
    const next = [...value];
    const [item] = next.splice(i, 1);
    next.splice(i + d, 0, item);
    onChange(next);
  };
  const add = () => {
    if (!draft.trim()) return;
    onChange([...value, draft.trim()]);
    setDraft("");
  };
  return (
    <div className="space-y-2">
      {value.map((item, i) => (
        <div key={i} className="flex items-start gap-2">
          <textarea
            aria-label={`Item ${i + 1}`}
            value={item}
            rows={Math.min(4, Math.max(1, Math.ceil(item.length / 80)))}
            onChange={(e) => onChange(value.map((v, j) => (j === i ? e.target.value : v)))}
            className={`${inputCls} border-border py-2 leading-6`}
          />
          <div className="flex shrink-0 gap-1 pt-1">
            <IconBtn label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
              <ArrowUp className="size-3.5" />
            </IconBtn>
            <IconBtn label="Move down" disabled={i === value.length - 1} onClick={() => move(i, 1)}>
              <ArrowDown className="size-3.5" />
            </IconBtn>
            <IconBtn label="Remove" onClick={() => onChange(value.filter((_, j) => j !== i))} danger>
              <Trash2 className="size-3.5" />
            </IconBtn>
          </div>
        </div>
      ))}
      <div className="flex gap-2">
        <input
          id={id}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder ?? "Add an item and press Enter"}
          className={`${inputCls} h-10 border-dashed border-border-hover`}
        />
        <button type="button" onClick={add} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:border-border-hover">
          <Plus className="size-4" aria-hidden="true" /> Add
        </button>
      </div>
    </div>
  );
}

function PairsEditor({ value, onChange, keys, labels }: { value: Record<string, string>[]; onChange: (v: Record<string, string>[]) => void; keys: [string, string]; labels: [string, string] }) {
  return (
    <div className="space-y-2">
      {value.map((row, i) => (
        <div key={i} className="grid gap-2 rounded-lg border border-border p-2.5 sm:grid-cols-[12rem_1fr_auto]">
          <input aria-label={labels[0]} value={row[keys[0]] ?? ""} placeholder={labels[0]} onChange={(e) => onChange(value.map((r, j) => (j === i ? { ...r, [keys[0]]: e.target.value } : r)))} className={`${inputCls} h-9 border-border`} />
          <input aria-label={labels[1]} value={row[keys[1]] ?? ""} placeholder={labels[1]} onChange={(e) => onChange(value.map((r, j) => (j === i ? { ...r, [keys[1]]: e.target.value } : r)))} className={`${inputCls} h-9 border-border`} />
          <IconBtn label="Remove row" onClick={() => onChange(value.filter((_, j) => j !== i))} danger>
            <Trash2 className="size-3.5" />
          </IconBtn>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...value, { [keys[0]]: "", [keys[1]]: "" }])} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-border-hover px-3 text-sm text-muted hover:text-foreground">
        <Plus className="size-4" aria-hidden="true" /> Add row
      </button>
    </div>
  );
}

function MultiSelect({ id, options, value, onChange }: { id: string; options: Option[]; value: string[]; onChange: (v: string[]) => void }) {
  const [q, setQ] = useState("");
  const selected = new Set(value);
  const groups = useMemo(() => {
    const filtered = options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase()));
    const map = new Map<string, Option[]>();
    for (const o of filtered) map.set(o.group ?? "", [...(map.get(o.group ?? "") ?? []), o]);
    return Array.from(map);
  }, [options, q]);
  const toggle = (v: string) => onChange(selected.has(v) ? value.filter((x) => x !== v) : [...value, v]);

  return (
    <div className="rounded-lg border border-border">
      <div className="flex items-center gap-2 border-b border-border px-3">
        <Search className="size-3.5 text-subtle" aria-hidden="true" />
        <input id={id} value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Filter… (${value.length} selected)`} className="h-9 w-full bg-transparent text-sm focus:outline-none" />
      </div>
      <div className="max-h-56 overflow-y-auto p-2">
        {groups.map(([group, opts]) => (
          <fieldset key={group} className="mb-2 last:mb-0">
            {group ? <legend className="px-1 pb-1 font-mono text-[10px] tracking-[0.12em] text-subtle uppercase">{group}</legend> : null}
            <div className="flex flex-wrap gap-1.5">
              {opts.map((o) => (
                <label key={o.value} className="cursor-pointer">
                  <input type="checkbox" className="peer sr-only" checked={selected.has(o.value)} onChange={() => toggle(o.value)} />
                  <span className="inline-flex rounded-md border border-border px-2 py-1 text-[12px] text-muted transition-colors peer-checked:border-accent peer-checked:bg-accent-soft peer-checked:text-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-accent hover:text-foreground">
                    {o.label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        {groups.length === 0 ? <p className="px-1 py-2 text-xs text-subtle">No matches.</p> : null}
      </div>
    </div>
  );
}

export function IconBtn({ label, onClick, children, disabled, danger }: { label: string; onClick: () => void; children: ReactNode; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`grid size-8 place-items-center rounded-md border border-border text-muted transition-colors disabled:opacity-30 ${danger ? "hover:border-red-400/50 hover:text-red-300" : "hover:border-border-hover hover:text-foreground"}`}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Renderer                                                            */
/* ------------------------------------------------------------------ */

type FormFieldsProps = {
  fields: FieldDef[];
  values: Values;
  errors: Record<string, string>;
  onChange: (name: string, value: unknown) => void;
  /** Slugs follow their source field until edited by hand. */
  slugTouched?: boolean;
  onSlugTouched?: () => void;
};

export function FormFields({ fields, values, errors, onChange, slugTouched, onSlugTouched }: FormFieldsProps) {
  const set = (field: FieldDef, value: unknown) => {
    onChange(field.name, value);
    // Auto-derive slugs from their source until manually edited.
    for (const f of fields) if (f.type === "slug" && f.from === field.name && !slugTouched) onChange(f.name, slugify(String(value)));
  };

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {fields.map((field) => {
        const id = `f-${field.name}`;
        const err = errors[field.name];
        const border = err ? "border-red-400/70" : "border-border hover:border-border-hover";
        const v = values[field.name];

        switch (field.type) {
          case "text":
          case "url":
          case "email":
            return (
              <Shell key={field.name} field={field} error={err} htmlFor={id}>
                <input id={id} type={field.type === "text" ? "text" : field.type} value={(v as string) ?? ""} placeholder={field.placeholder} onChange={(e) => set(field, e.target.value)} aria-invalid={!!err} className={`${inputCls} h-10 ${border}`} />
              </Shell>
            );
          case "color":
            return (
              <Shell key={field.name} field={field} error={err} htmlFor={id}>
                <div className="flex gap-2">
                  <input type="color" aria-label={`${field.label} picker`} value={(v as string) || "#4f7dff"} onChange={(e) => set(field, e.target.value)} className="h-10 w-12 cursor-pointer rounded-lg border border-border bg-background p-1" />
                  <input id={id} value={(v as string) ?? ""} placeholder="#4F7DFF" onChange={(e) => set(field, e.target.value)} className={`${inputCls} h-10 font-mono ${border}`} />
                </div>
              </Shell>
            );
          case "slug":
            return (
              <Shell key={field.name} field={{ ...field, help: field.help ?? "Lowercase letters, numbers and hyphens. Used in the URL." }} error={err} htmlFor={id}>
                <input
                  id={id}
                  value={(v as string) ?? ""}
                  onChange={(e) => {
                    onSlugTouched?.();
                    onChange(field.name, slugify(e.target.value) || e.target.value.toLowerCase());
                  }}
                  aria-invalid={!!err}
                  className={`${inputCls} h-10 font-mono ${border}`}
                />
              </Shell>
            );
          case "textarea":
            return (
              <Shell key={field.name} field={field} error={err} htmlFor={id}>
                <textarea id={id} rows={field.rows ?? 4} value={(v as string) ?? ""} placeholder={field.placeholder} onChange={(e) => set(field, e.target.value)} aria-invalid={!!err} className={`${inputCls} resize-y py-2.5 leading-6 ${border}`} />
              </Shell>
            );
          case "month":
            return (
              <Shell key={field.name} field={field} error={err} htmlFor={id}>
                <input id={id} type="month" value={(v as string) ?? ""} onChange={(e) => set(field, e.target.value)} aria-invalid={!!err} className={`${inputCls} h-10 ${border} [color-scheme:dark]`} />
              </Shell>
            );
          case "number":
            return (
              <Shell key={field.name} field={field} error={err} htmlFor={id}>
                <input id={id} type="number" min={0} value={(v as number) ?? 0} onChange={(e) => set(field, Number(e.target.value))} className={`${inputCls} h-10 ${border}`} />
              </Shell>
            );
          case "checkbox":
            return (
              <div key={field.name} className={field.wide ? "sm:col-span-2" : undefined}>
                <label htmlFor={id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 hover:border-border-hover">
                  <input id={id} type="checkbox" checked={Boolean(v)} onChange={(e) => set(field, e.target.checked)} className="mt-0.5 size-4 accent-[#4f7dff]" />
                  <span>
                    <span className="block text-[13px] font-medium">{field.label}</span>
                    {field.help ? <span className="mt-0.5 block text-xs text-subtle">{field.help}</span> : null}
                  </span>
                </label>
              </div>
            );
          case "select":
            return (
              <Shell key={field.name} field={field} error={err} htmlFor={id}>
                <select id={id} value={(v as string) ?? ""} onChange={(e) => set(field, e.target.value)} aria-invalid={!!err} className={`${inputCls} h-10 ${border}`}>
                  {field.allowEmpty !== undefined ? <option value="">{field.allowEmpty}</option> : null}
                  {field.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </Shell>
            );
          case "list":
            return (
              <Shell key={field.name} field={{ ...field, wide: true }} error={err} htmlFor={id}>
                <ListEditor id={id} value={(v as string[]) ?? []} onChange={(x) => set(field, x)} placeholder={field.placeholder} />
              </Shell>
            );
          case "pairs":
            return (
              <Shell key={field.name} field={{ ...field, wide: true }} error={err}>
                <PairsEditor value={(v as Record<string, string>[]) ?? []} onChange={(x) => set(field, x)} keys={field.keys} labels={field.labels} />
              </Shell>
            );
          case "multiselect":
            return (
              <Shell key={field.name} field={{ ...field, wide: field.wide ?? true }} error={err} htmlFor={id}>
                <MultiSelect id={id} options={field.options} value={(v as string[]) ?? []} onChange={(x) => set(field, x)} />
              </Shell>
            );
          case "media":
            return (
              <Shell key={field.name} field={field} error={err}>
                <MediaPicker kind={field.kind} value={(v as string | null) ?? null} onChange={(x) => set(field, x)} />
              </Shell>
            );
        }
      })}
    </div>
  );
}
