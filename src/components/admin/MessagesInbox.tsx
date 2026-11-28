"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Archive, CheckCheck, ExternalLink, Inbox, Loader2, Mail, MailOpen, Reply, Search, Trash2 } from "lucide-react";

import { adminFetch } from "@/components/admin/api";
import { useFeedback } from "@/components/admin/Feedback";
import { Badge } from "@/components/admin/resource-config";
import { formatDate } from "@/lib/format";
import { INQUIRY_LABELS, INQUIRY_TYPES } from "@/lib/validations";

type Status = "NEW" | "READ" | "REPLIED" | "ARCHIVED";
type Message = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  inquiryType: (typeof INQUIRY_TYPES)[number];
  status: Status;
  emailStatus: "PENDING" | "SENT" | "FAILED" | "NOT_CONFIGURED";
  createdAt: string;
  relatedProject: { id: string; title: string; slug: string } | null;
};

const STATUS_TABS: { value: string; label: string }[] = [
  { value: "ACTIVE", label: "Inbox" },
  { value: "NEW", label: "Unread" },
  { value: "REPLIED", label: "Replied" },
  { value: "ARCHIVED", label: "Archived" },
];

export default function MessagesInbox() {
  const router = useRouter();
  const params = useSearchParams();
  const { toast, confirm } = useFeedback();
  const [status, setStatus] = useState("ACTIVE");
  const [type, setType] = useState("");
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Message[] | null>(null);
  const [total, setTotal] = useState(0);
  const [openId, setOpenId] = useState<string | null>(params.get("open"));

  const load = useCallback(async () => {
    const sp = new URLSearchParams({ status, pageSize: "50" });
    if (type) sp.set("inquiryType", type);
    if (q.trim()) sp.set("q", q.trim());
    const r = await adminFetch<{ items: Message[]; total: number }>(`/api/admin/messages?${sp}`);
    if (r.ok) {
      setItems(r.data.items);
      setTotal(r.data.total);
    } else toast("error", r.error.message);
  }, [status, type, q, toast]);

  const markRead = useRef(false);

  useEffect(() => {
    const t = window.setTimeout(load, 150);
    return () => window.clearTimeout(t);
  }, [load]);

  const setMessageStatus = useCallback(
    async (id: string, next: Status, quiet = false) => {
      const r = await adminFetch(`/api/admin/messages/${id}`, { method: "PATCH", body: { status: next } });
      if (!r.ok) return toast("error", r.error.message);
      setItems((list) => list?.map((m) => (m.id === id ? { ...m, status: next } : m)) ?? null);
      if (!quiet) toast("success", `Marked as ${next.toLowerCase()}.`);
      router.refresh(); // keeps the sidebar badge accurate
    },
    [router, toast],
  );

  const open = items?.find((m) => m.id === openId) ?? null;

  /** Opening an unread message marks it read (done in the event, not an effect). */
  const openMessage = (m: Message) => {
    setOpenId(m.id);
    if (m.status === "NEW") void setMessageStatus(m.id, "READ", true);
  };

  // A message deep-linked from the dashboard (?open=id) is marked read once the list arrives.
  useEffect(() => {
    if (markRead.current || !items || !openId) return;
    markRead.current = true;
    const target = items.find((m) => m.id === openId);
    if (target?.status === "NEW") {
      void adminFetch(`/api/admin/messages/${target.id}`, { method: "PATCH", body: { status: "READ" } }).then(() => router.refresh());
    }
  }, [items, openId, router]);

  const remove = async (m: Message) => {
    const ok = await confirm({ title: "Delete this message?", body: `From ${m.name}. This cannot be undone — archive it instead to keep a record.`, confirmLabel: "Delete", danger: true });
    if (!ok) return;
    const r = await adminFetch(`/api/admin/messages/${m.id}`, { method: "DELETE" });
    if (!r.ok) return toast("error", r.error.message);
    setOpenId(null);
    toast("success", "Message deleted.");
    void load();
    router.refresh();
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1" role="tablist" aria-label="Status">
          {STATUS_TABS.map((t) => (
            <button
              key={t.value}
              role="tab"
              type="button"
              aria-selected={status === t.value}
              onClick={() => setStatus(t.value)}
              className={`rounded-md px-3 py-1.5 text-sm ${status === t.value ? "bg-surface text-foreground" : "text-muted hover:text-foreground"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <select aria-label="Inquiry type" value={type} onChange={(e) => setType(e.target.value)} className="h-9 rounded-lg border border-border bg-background px-2.5 text-sm">
          <option value="">All inquiry types</option>
          {INQUIRY_TYPES.map((t) => (
            <option key={t} value={t}>
              {INQUIRY_LABELS[t]}
            </option>
          ))}
        </select>
        <label className="relative ml-auto">
          <span className="sr-only">Search messages</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-subtle" aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="h-9 w-52 rounded-lg border border-border bg-background pr-3 pl-8 text-sm focus:border-accent focus:outline-none" />
        </label>
      </div>

      <div className="mt-5 grid min-h-[28rem] overflow-hidden rounded-xl border border-border lg:grid-cols-[22rem_1fr]">
        <ul className="max-h-[70vh] divide-y divide-border overflow-y-auto border-b border-border lg:border-r lg:border-b-0" aria-label="Messages">
          {items === null ? (
            <li className="flex items-center gap-2 p-5 text-sm text-muted">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Loading…
            </li>
          ) : items.length === 0 ? (
            <li className="flex flex-col items-center gap-2 p-10 text-center text-sm text-muted">
              <Inbox className="size-6 text-subtle" aria-hidden="true" /> Nothing here.
            </li>
          ) : (
            items.map((m) => (
              <li key={m.id}>
                <button type="button" onClick={() => openMessage(m)} aria-current={m.id === openId} className={`block w-full px-4 py-3.5 text-left transition-colors ${m.id === openId ? "bg-accent-soft/50" : "hover:bg-surface/50"}`}>
                  <span className="flex items-center justify-between gap-2">
                    <span className={`truncate text-sm ${m.status === "NEW" ? "font-semibold text-foreground" : "text-muted"}`}>{m.name}</span>
                    <span className="shrink-0 font-mono text-[10px] text-subtle">{formatDate(m.createdAt)}</span>
                  </span>
                  <span className={`mt-0.5 block truncate text-sm ${m.status === "NEW" ? "text-foreground" : "text-muted"}`}>
                    {m.status === "NEW" ? <span className="mr-1.5 inline-block size-1.5 rounded-full bg-accent align-middle" aria-label="unread" /> : null}
                    {m.subject}
                  </span>
                  <span className="mt-1 block text-[11px] text-subtle">{INQUIRY_LABELS[m.inquiryType]}</span>
                </button>
              </li>
            ))
          )}
        </ul>

        <div className="p-6">
          {open ? (
            <article aria-labelledby="msg-subject">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 id="msg-subject" className="text-xl font-semibold tracking-tight">
                    {open.subject}
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    {open.name} · <a href={`mailto:${open.email}`} className="text-sky hover:underline">{open.email}</a>
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <Badge tone="blue">{INQUIRY_LABELS[open.inquiryType]}</Badge>
                    <Badge tone={open.status === "NEW" ? "blue" : open.status === "REPLIED" ? "green" : "muted"}>{open.status.toLowerCase()}</Badge>
                    <Badge tone={open.emailStatus === "SENT" ? "green" : open.emailStatus === "FAILED" ? "amber" : "muted"}>email: {open.emailStatus.toLowerCase().replace("_", " ")}</Badge>
                  </div>
                </div>
                <p className="font-mono text-xs text-subtle">{new Date(open.createdAt).toLocaleString("en-GB")}</p>
              </div>

              {open.relatedProject ? (
                <Link href={`/admin/projects/${open.relatedProject.id}/edit`} className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm hover:border-border-hover">
                  Re: {open.relatedProject.title} <ExternalLink className="size-3.5" aria-hidden="true" />
                </Link>
              ) : null}

              <p className="mt-6 leading-7 whitespace-pre-wrap text-foreground/90">{open.message}</p>

              <div className="mt-8 flex flex-wrap gap-2 border-t border-border pt-5">
                <a
                  href={`mailto:${open.email}?subject=${encodeURIComponent(`Re: ${open.subject}`)}`}
                  onClick={() => open.status !== "REPLIED" && setMessageStatus(open.id, "REPLIED", true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3.5 text-sm font-semibold text-white hover:bg-accent-hover"
                >
                  <Reply className="size-4" aria-hidden="true" /> Reply by email
                </a>
                <button type="button" onClick={() => setMessageStatus(open.id, "REPLIED")} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:border-border-hover">
                  <CheckCheck className="size-4" aria-hidden="true" /> Mark replied
                </button>
                <button type="button" onClick={() => setMessageStatus(open.id, "NEW")} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:border-border-hover">
                  <Mail className="size-4" aria-hidden="true" /> Mark unread
                </button>
                <button type="button" onClick={() => setMessageStatus(open.id, open.status === "ARCHIVED" ? "READ" : "ARCHIVED")} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:border-border-hover">
                  <Archive className="size-4" aria-hidden="true" /> {open.status === "ARCHIVED" ? "Unarchive" : "Archive"}
                </button>
                <button type="button" onClick={() => remove(open)} className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-400/30 px-3 text-sm text-red-300 hover:bg-red-400/10">
                  <Trash2 className="size-4" aria-hidden="true" /> Delete
                </button>
              </div>
            </article>
          ) : (
            <div className="grid h-full place-items-center text-center text-sm text-muted">
              <p className="flex flex-col items-center gap-2">
                <MailOpen className="size-6 text-subtle" aria-hidden="true" />
                {total ? "Select a message to read it." : "Messages from the contact form appear here."}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
