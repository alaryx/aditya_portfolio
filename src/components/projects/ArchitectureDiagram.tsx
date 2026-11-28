import { ArrowRight, Database, Globe, Monitor, Server, Workflow } from "lucide-react";

import type { Architecture } from "@/lib/validations";

const KIND_META = {
  client: { label: "Client", Icon: Monitor, tone: "text-sky border-sky/30 bg-sky/[0.06]" },
  server: { label: "Server", Icon: Server, tone: "text-accent border-accent/35 bg-accent/[0.07]" },
  service: { label: "Service", Icon: Workflow, tone: "text-violet border-violet/35 bg-violet/[0.07]" },
  data: { label: "Data", Icon: Database, tone: "text-[var(--syn-string)] border-[var(--syn-string)]/30 bg-[var(--syn-string)]/[0.05]" },
  external: { label: "External", Icon: Globe, tone: "text-muted border-border-hover bg-elevated" },
} as const;

const COLUMN_ORDER = ["client", "server", "service", "data", "external"] as const;

/**
 * Renders a project's stored architecture as layered columns (client → server
 * → services → data → external) plus an explicit, ordered data-flow list.
 * The list is the accessible description; the columns are the visual.
 */
export default function ArchitectureDiagram({ architecture, title }: { architecture: Architecture; title: string }) {
  const columns = COLUMN_ORDER.map((kind) => ({ kind, nodes: architecture.nodes.filter((n) => n.kind === kind) })).filter((c) => c.nodes.length);
  const byId = new Map(architecture.nodes.map((n) => [n.id, n]));

  return (
    <figure className="overflow-hidden rounded-2xl border border-border bg-surface/50">
      <div
        className="blueprint-local grid gap-4 p-5 sm:p-7 md:gap-0"
        style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, 11rem), 1fr))` }}
        aria-hidden="true"
      >
        {columns.map((col, ci) => {
          const meta = KIND_META[col.kind];
          return (
            <div key={col.kind} className="relative flex flex-col gap-3 md:px-3">
              <p className="font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">{meta.label}</p>
              {col.nodes.map((node) => (
                <div key={node.id} className={`rounded-lg border p-3.5 ${meta.tone}`}>
                  <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <meta.Icon className="size-4 shrink-0" />
                    {node.label}
                  </p>
                  {node.detail ? <p className="mt-1.5 text-xs leading-5 text-muted">{node.detail}</p> : null}
                </div>
              ))}
              {ci < columns.length - 1 ? (
                <ArrowRight className="absolute top-1/2 -right-2 hidden size-4 -translate-y-1/2 text-border-hover md:block" />
              ) : null}
            </div>
          );
        })}
      </div>
      {architecture.edges.length ? (
        <figcaption className="border-t border-border px-5 py-5 sm:px-7">
          <p className="font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">Data flow — {title}</p>
          <ol className="mt-3 space-y-2">
            {architecture.edges.map((e, i) => (
              <li key={i} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <span className="font-mono text-[11px] text-subtle">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-foreground">{byId.get(e.from)?.label}</span>
                <ArrowRight className="size-3.5 text-accent" aria-label="to" />
                <span className="text-foreground">{byId.get(e.to)?.label}</span>
                {e.label ? <span className="font-mono text-xs text-muted">— {e.label}</span> : null}
              </li>
            ))}
          </ol>
        </figcaption>
      ) : null}
    </figure>
  );
}
