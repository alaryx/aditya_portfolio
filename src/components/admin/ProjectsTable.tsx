"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Star, Trash2 } from "lucide-react";

import { adminFetch } from "@/components/admin/api";
import { useFeedback } from "@/components/admin/Feedback";
import { IconBtn } from "@/components/admin/fields";
import { Badge } from "@/components/admin/resource-config";
import { formatDate } from "@/lib/format";

type Row = {
  id: string;
  title: string;
  slug: string;
  category: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  featured: boolean;
  updatedAt: string | Date;
  _count: { skills: number; media: number };
};

const FILTERS = ["ALL", "PUBLISHED", "DRAFT", "ARCHIVED"] as const;

export default function ProjectsTable({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const { toast, confirm } = useFeedback();
  const [, startTransition] = useTransition();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("ALL");
  const [order, setOrder] = useState(rows);
  const [synced, setSynced] = useState(rows);
  if (synced !== rows) {
    setSynced(rows);
    setOrder(rows);
  }

  const visible = filter === "ALL" ? order : order.filter((r) => r.status === filter);
  const refresh = () => startTransition(() => router.refresh());

  const move = async (i: number, d: number) => {
    const next = [...order];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x);
    setOrder(next);
    const r = await adminFetch("/api/admin/projects/reorder", { method: "POST", body: { ids: next.map((p) => p.id) } });
    if (!r.ok) {
      toast("error", r.error.message);
      setOrder(rows);
    } else refresh();
  };

  const remove = async (row: Row) => {
    const ok = await confirm({ title: `Delete “${row.title}”?`, body: "This permanently removes the project and its links. Media files stay in the library.", confirmLabel: "Delete", danger: true });
    if (!ok) return;
    const r = await adminFetch(`/api/admin/projects/${row.id}`, { method: "DELETE" });
    if (!r.ok) return toast("error", r.error.message);
    toast("success", "Project deleted.");
    refresh();
  };

  return (
    <div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={`rounded-full border px-3 py-1 text-xs font-medium ${filter === f ? "border-accent bg-accent text-white" : "border-border text-muted hover:text-foreground"}`}
          >
            {f === "ALL" ? "All" : f.toLowerCase()} <span className="opacity-70">{f === "ALL" ? order.length : order.filter((r) => r.status === f).length}</span>
          </button>
        ))}
      </div>
      <div className="mt-4 overflow-hidden rounded-xl border border-border">
        {visible.length === 0 ? (
          <p className="px-6 py-14 text-center text-sm text-muted">No projects here.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface/60 font-mono text-[10px] tracking-[0.12em] text-subtle uppercase">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  Project
                </th>
                <th scope="col" className="hidden px-4 py-2.5 font-medium md:table-cell">
                  Status
                </th>
                <th scope="col" className="hidden px-4 py-2.5 font-medium lg:table-cell">
                  Content
                </th>
                <th scope="col" className="hidden px-4 py-2.5 font-medium lg:table-cell">
                  Updated
                </th>
                <th scope="col" className="px-4 py-2.5">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visible.map((row) => {
                const i = order.indexOf(row);
                return (
                  <tr key={row.id} className="hover:bg-surface/40">
                    <td className="px-4 py-3">
                      <Link href={`/admin/projects/${row.id}/edit`} className="font-medium text-foreground hover:text-accent">
                        {row.title}
                      </Link>
                      {row.featured ? <Star className="ml-1.5 inline size-3.5 fill-accent text-accent" aria-label="Featured" /> : null}
                      <p className="text-xs text-subtle">{row.category}</p>
                    </td>
                    <td className="hidden px-4 py-3 md:table-cell">
                      <Badge tone={row.status === "PUBLISHED" ? "green" : row.status === "ARCHIVED" ? "amber" : "muted"}>{row.status.toLowerCase()}</Badge>
                    </td>
                    <td className="hidden px-4 py-3 font-mono text-xs text-muted lg:table-cell">
                      {row._count.skills} tech · {row._count.media} media
                    </td>
                    <td className="hidden px-4 py-3 text-xs text-muted lg:table-cell">{formatDate(row.updatedAt)}</td>
                    <td className="px-4 py-2">
                      <div className="flex justify-end gap-1.5">
                        {filter === "ALL" ? (
                          <>
                            <IconBtn label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                              <ArrowUp className="size-3.5" />
                            </IconBtn>
                            <IconBtn label="Move down" disabled={i === order.length - 1} onClick={() => move(i, 1)}>
                              <ArrowDown className="size-3.5" />
                            </IconBtn>
                          </>
                        ) : null}
                        {row.status !== "DRAFT" ? (
                          <a href={`/projects/${row.slug}`} target="_blank" rel="noopener noreferrer" aria-label="View on site" className="grid size-8 place-items-center rounded-md border border-border text-muted hover:text-foreground">
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                          </a>
                        ) : null}
                        <Link href={`/admin/projects/${row.id}/edit`} aria-label="Edit" className="grid size-8 place-items-center rounded-md border border-border text-muted hover:text-foreground">
                          <Pencil className="size-3.5" aria-hidden="true" />
                        </Link>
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
    </div>
  );
}
