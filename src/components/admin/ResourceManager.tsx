"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Loader2, Pencil, Plus, Search, Trash2, X } from "lucide-react";

import { adminFetch, fieldErrors } from "@/components/admin/api";
import { useFeedback } from "@/components/admin/Feedback";
import { FormFields, IconBtn, type Values } from "@/components/admin/fields";
import { RESOURCE_CONFIG, type RelationOptions } from "@/components/admin/resource-config";

type Row = Record<string, unknown> & { id: string };

/**
 * Generic CMS screen: searchable table, create/edit drawer, guarded delete
 * and reordering. Each mutation goes through the validated admin API, then
 * refreshes server data.
 */
export default function ResourceManager({ resource, rows, options }: { resource: string; rows: Row[]; options: RelationOptions }) {
  const config = RESOURCE_CONFIG[resource];
  const router = useRouter();
  const { toast, confirm } = useFeedback();
  const [, startTransition] = useTransition();
  const [order, setOrder] = useState(rows);
  const [syncedRows, setSyncedRows] = useState(rows);
  const [q, setQ] = useState("");

  const [editing, setEditing] = useState<{ id: string | null } | null>(null);
  const [values, setValues] = useState<Values>(config.defaults);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [slugTouched, setSlugTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const drawerRef = useRef<HTMLDialogElement>(null);

  // Keep local order in sync when the server sends fresh rows.
  if (syncedRows !== rows) {
    setSyncedRows(rows);
    setOrder(rows);
  }

  useEffect(() => {
    if (editing) drawerRef.current?.showModal();
    else drawerRef.current?.close();
  }, [editing]);

  const refresh = () => startTransition(() => router.refresh());

  const openNew = () => {
    setValues({ ...config.defaults, displayOrder: order.length + 1 });
    setErrors({});
    setSlugTouched(false);
    setEditing({ id: null });
  };

  const openEdit = async (id: string) => {
    setErrors({});
    setSlugTouched(true);
    setEditing({ id });
    setLoading(true);
    const r = await adminFetch<Row>(`/api/admin/${resource}/${id}`);
    setLoading(false);
    if (!r.ok) {
      toast("error", r.error.message);
      setEditing(null);
      return;
    }
    setValues(config.toForm(r.data));
  };

  const save = async () => {
    setSaving(true);
    const isNew = !editing?.id;
    const r = await adminFetch(isNew ? `/api/admin/${resource}` : `/api/admin/${resource}/${editing!.id}`, { method: isNew ? "POST" : "PATCH", body: values });
    setSaving(false);
    if (!r.ok) {
      setErrors(fieldErrors(r.error.fields));
      toast("error", r.error.message);
      return;
    }
    toast("success", `${config.label} ${isNew ? "created" : "saved"}. Public pages update immediately.`);
    setEditing(null);
    refresh();
  };

  const remove = async (row: Row) => {
    const ok = await confirm({
      title: `Delete this ${config.label.toLowerCase()}?`,
      body: "This permanently removes the record and its links. This cannot be undone.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    const r = await adminFetch(`/api/admin/${resource}/${row.id}`, { method: "DELETE" });
    if (!r.ok) return toast("error", r.error.message);
    toast("success", `${config.label} deleted.`);
    refresh();
  };

  const move = async (i: number, d: number) => {
    const next = [...order];
    const [item] = next.splice(i, 1);
    next.splice(i + d, 0, item);
    setOrder(next);
    const r = await adminFetch(`/api/admin/${resource}/reorder`, { method: "POST", body: { ids: next.map((x) => x.id) } });
    if (!r.ok) {
      toast("error", r.error.message);
      setOrder(rows);
    } else refresh();
  };

  const needle = q.trim().toLowerCase();
  const visible = needle ? order.filter((r) => JSON.stringify(r).toLowerCase().includes(needle)) : order;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-muted">{config.description}</p>
        <div className="flex items-center gap-2">
          <label className="relative">
            <span className="sr-only">Filter {config.plural.toLowerCase()}</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-subtle" aria-hidden="true" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter…" className="h-9 w-44 rounded-lg border border-border bg-background pr-3 pl-8 text-sm focus:border-accent focus:outline-none" />
          </label>
          <button type="button" onClick={openNew} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3.5 text-sm font-semibold text-white hover:bg-accent-hover">
            <Plus className="size-4" aria-hidden="true" /> New {config.label.toLowerCase()}
          </button>
        </div>
      </div>

      <div className="mt-5 overflow-hidden rounded-xl border border-border">
        {visible.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-semibold">{order.length ? "No matches." : `No ${config.plural.toLowerCase()} yet.`}</p>
            {!order.length ? (
              <button type="button" onClick={openNew} className="mt-3 text-sm font-semibold text-accent hover:underline">
                Create the first one
              </button>
            ) : null}
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface/60 font-mono text-[10px] tracking-[0.12em] text-subtle uppercase">
              <tr>
                {config.columns.map((c) => (
                  <th key={c.label} scope="col" className={`px-4 py-2.5 font-medium ${c.className ?? ""}`}>
                    {c.label}
                  </th>
                ))}
                <th scope="col" className="px-4 py-2.5 text-right font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visible.map((row) => {
                const i = order.indexOf(row);
                const href = config.publicHref?.(row);
                return (
                  <tr key={row.id} className="transition-colors hover:bg-surface/40">
                    {config.columns.map((c) => (
                      <td key={c.label} className={`px-4 py-3 text-muted ${c.className ?? ""}`}>
                        {c.render(row)}
                      </td>
                    ))}
                    <td className="px-4 py-2">
                      <div className="flex justify-end gap-1.5">
                        {config.reorderable && !needle ? (
                          <>
                            <IconBtn label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                              <ArrowUp className="size-3.5" />
                            </IconBtn>
                            <IconBtn label="Move down" disabled={i === order.length - 1} onClick={() => move(i, 1)}>
                              <ArrowDown className="size-3.5" />
                            </IconBtn>
                          </>
                        ) : null}
                        {href ? (
                          <a href={href} target="_blank" rel="noopener noreferrer" aria-label="View on site" title="View on site" className="grid size-8 place-items-center rounded-md border border-border text-muted hover:text-foreground">
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                          </a>
                        ) : null}
                        <IconBtn label="Edit" onClick={() => openEdit(row.id)}>
                          <Pencil className="size-3.5" />
                        </IconBtn>
                        <IconBtn label="Delete" onClick={() => remove(row)} danger>
                          <Trash2 className="size-3.5" />
                        </IconBtn>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <dialog
        ref={drawerRef}
        onClose={() => setEditing(null)}
        aria-labelledby="drawer-title"
        className="ml-auto h-dvh max-h-dvh w-[min(100vw,44rem)] max-w-none border-l border-border-hover bg-surface p-0 text-foreground backdrop:bg-black/60"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
          className="flex h-full flex-col"
        >
          <div className="flex items-center justify-between border-b border-border px-6 py-4">
            <h2 id="drawer-title" className="text-lg font-semibold">
              {editing?.id ? `Edit ${config.label.toLowerCase()}` : `New ${config.label.toLowerCase()}`}
            </h2>
            <button type="button" onClick={() => setEditing(null)} aria-label="Close" className="grid size-9 place-items-center rounded-md hover:bg-elevated">
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-6">
            {loading ? (
              <p className="flex items-center gap-2 text-sm text-muted">
                <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Loading…
              </p>
            ) : (
              <FormFields
                fields={config.fields(options)}
                values={values}
                errors={errors}
                onChange={(name, v) => setValues((s) => ({ ...s, [name]: v }))}
                slugTouched={slugTouched}
                onSlugTouched={() => setSlugTouched(true)}
              />
            )}
          </div>
          <div className="flex items-center justify-end gap-2 border-t border-border px-6 py-4">
            <button type="button" onClick={() => setEditing(null)} className="h-10 rounded-lg border border-border px-4 text-sm font-semibold hover:border-border-hover">
              Cancel
            </button>
            <button type="submit" disabled={saving || loading} className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60">
              {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              {editing?.id ? "Save changes" : "Create"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
