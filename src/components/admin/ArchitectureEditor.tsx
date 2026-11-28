"use client";

import { Plus, Trash2 } from "lucide-react";

import { IconBtn } from "@/components/admin/fields";
import ArchitectureDiagram from "@/components/projects/ArchitectureDiagram";
import { slugify } from "@/lib/slug";
import { ARCHITECTURE_KINDS, type Architecture } from "@/lib/validations";

const input = "h-9 w-full rounded-lg border border-border bg-background px-3 text-sm focus:border-accent focus:outline-none";

/**
 * Structured editor for a project's architecture diagram. Leave it off when
 * the real architecture isn't documented — the public page then omits it.
 */
export default function ArchitectureEditor({ value, onChange, title, error }: { value: Architecture | null; onChange: (v: Architecture | null) => void; title: string; error?: string }) {
  if (!value) {
    return (
      <div className="rounded-xl border border-dashed border-border-hover p-6 text-center">
        <p className="text-sm text-muted">No architecture documented. The case study will skip this section.</p>
        <button
          type="button"
          onClick={() => onChange({ nodes: [{ id: "client", label: "Frontend", kind: "client" }], edges: [] })}
          className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:border-border-hover"
        >
          <Plus className="size-4" aria-hidden="true" /> Document architecture
        </button>
      </div>
    );
  }

  const setNode = (i: number, patch: Partial<Architecture["nodes"][number]>) =>
    onChange({ ...value, nodes: value.nodes.map((n, j) => (j === i ? { ...n, ...patch } : n)) });
  const setEdge = (i: number, patch: Partial<Architecture["edges"][number]>) =>
    onChange({ ...value, edges: value.edges.map((e, j) => (j === i ? { ...e, ...patch } : e)) });

  const removeNode = (i: number) => {
    const id = value.nodes[i].id;
    onChange({ nodes: value.nodes.filter((_, j) => j !== i), edges: value.edges.filter((e) => e.from !== id && e.to !== id) });
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-[13px] font-medium">Components</p>
        <div className="space-y-2">
          {value.nodes.map((n, i) => (
            <div key={i} className="grid gap-2 rounded-lg border border-border p-2.5 sm:grid-cols-[8rem_1fr_8rem_1.3fr_auto]">
              <input aria-label="Node id" value={n.id} onChange={(e) => setNode(i, { id: slugify(e.target.value) || e.target.value })} className={`${input} font-mono text-xs`} />
              <input aria-label="Label" value={n.label} placeholder="Label" onChange={(e) => setNode(i, { label: e.target.value })} className={input} />
              <select aria-label="Layer" value={n.kind} onChange={(e) => setNode(i, { kind: e.target.value as Architecture["nodes"][number]["kind"] })} className={input}>
                {ARCHITECTURE_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              <input aria-label="Detail" value={n.detail ?? ""} placeholder="Detail (optional)" onChange={(e) => setNode(i, { detail: e.target.value || undefined })} className={input} />
              <IconBtn label="Remove component" onClick={() => removeNode(i)} danger>
                <Trash2 className="size-3.5" />
              </IconBtn>
            </div>
          ))}
          <button
            type="button"
            onClick={() => onChange({ ...value, nodes: [...value.nodes, { id: `node-${value.nodes.length + 1}`, label: "", kind: "server" }] })}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-border-hover px-3 text-sm text-muted hover:text-foreground"
          >
            <Plus className="size-4" aria-hidden="true" /> Add component
          </button>
        </div>
      </div>

      <div>
        <p className="mb-2 text-[13px] font-medium">Data flow</p>
        <div className="space-y-2">
          {value.edges.map((e, i) => (
            <div key={i} className="grid gap-2 rounded-lg border border-border p-2.5 sm:grid-cols-[1fr_1fr_1.4fr_auto]">
              {(["from", "to"] as const).map((k) => (
                <select key={k} aria-label={k} value={e[k]} onChange={(ev) => setEdge(i, { [k]: ev.target.value })} className={input}>
                  {value.nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {k === "from" ? "From: " : "To: "}
                      {n.label || n.id}
                    </option>
                  ))}
                </select>
              ))}
              <input aria-label="Flow label" value={e.label ?? ""} placeholder="What flows (optional)" onChange={(ev) => setEdge(i, { label: ev.target.value || undefined })} className={input} />
              <IconBtn label="Remove flow" onClick={() => onChange({ ...value, edges: value.edges.filter((_, j) => j !== i) })} danger>
                <Trash2 className="size-3.5" />
              </IconBtn>
            </div>
          ))}
          <button
            type="button"
            disabled={value.nodes.length < 2}
            onClick={() => onChange({ ...value, edges: [...value.edges, { from: value.nodes[0].id, to: value.nodes[1].id }] })}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-border-hover px-3 text-sm text-muted hover:text-foreground disabled:opacity-40"
          >
            <Plus className="size-4" aria-hidden="true" /> Add flow
          </button>
        </div>
      </div>

      {error ? (
        <p className="text-xs text-red-300" role="alert">
          {error}
        </p>
      ) : null}

      <div className="flex items-center justify-between">
        <p className="font-mono text-[10px] tracking-[0.14em] text-subtle uppercase">Preview</p>
        <button type="button" onClick={() => onChange(null)} className="text-xs text-red-300 hover:underline">
          Remove architecture
        </button>
      </div>
      {value.nodes.every((n) => n.label) ? <ArchitectureDiagram architecture={value} title={title || "Project"} /> : <p className="text-xs text-subtle">Give every component a label to preview.</p>}
    </div>
  );
}
