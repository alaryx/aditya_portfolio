"use client";

import { useSearchParams } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Info, Loader2, Mail, Send } from "lucide-react";

type ProjectOption = { slug: string; title: string };

const INQUIRIES = [
  { value: "EMPLOYMENT", label: "Employment" },
  { value: "FREELANCE", label: "Freelance" },
  { value: "COLLABORATION", label: "Collaboration" },
  { value: "TECHNICAL_DISCUSSION", label: "Technical discussion" },
  { value: "OTHER", label: "Other" },
] as const;

type Fields = { name: string; email: string; subject: string; message: string; inquiryType: string; relatedProjectSlug: string };
type Errors = Partial<Record<keyof Fields, string>>;

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "stored"; emailStatus: "SENT" | "FAILED" | "NOT_CONFIGURED" | "PENDING" }
  | { kind: "error"; message: string; mailto?: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(f: Fields): Errors {
  const e: Errors = {};
  if (f.name.trim().length < 2) e.name = "Please enter your name.";
  if (!EMAIL_RE.test(f.email.trim())) e.email = "Please enter a valid email address.";
  if (f.subject.trim().length < 3) e.subject = "Please add a short subject.";
  if (f.message.trim().length < 10) e.message = "Please write at least 10 characters.";
  return e;
}

const inputBase =
  "mt-2 w-full rounded-lg border bg-background px-4 text-[15px] text-foreground placeholder:text-subtle transition-colors focus:border-accent focus:outline-none focus-visible:outline-none";

/**
 * Contact form. Every success message reflects what the server actually did:
 * the message is always stored in PostgreSQL first, and the email
 * notification status is reported separately and truthfully.
 */
export default function ContactForm({ projects, email }: { projects: ProjectOption[]; email: string }) {
  const params = useSearchParams();
  const preset = params.get("project") ?? "";
  const presetProject = projects.find((p) => p.slug === preset);
  const startedAt = useRef<number>(0);

  const [fields, setFields] = useState<Fields>({
    name: "",
    email: "",
    subject: presetProject ? `A project like ${presetProject.title}` : "",
    message: "",
    inquiryType: presetProject ? "FREELANCE" : "EMPLOYMENT",
    relatedProjectSlug: presetProject?.slug ?? "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const update = (key: keyof Fields) => (e: { target: { value: string } }) => {
    if (!startedAt.current) startedAt.current = performance.now();
    setFields((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const mailto = () =>
    `mailto:${email}?subject=${encodeURIComponent(fields.subject)}&body=${encodeURIComponent(`${fields.message}\n\n— ${fields.name} (${fields.email})`)}`;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const found = validate(fields);
    setErrors(found);
    if (Object.keys(found).length) {
      form.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }
    setStatus({ kind: "sending" });
    const company = (form.elements.namedItem("company") as HTMLInputElement | null)?.value ?? "";
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...fields,
          company,
          elapsedMs: startedAt.current ? Math.round(performance.now() - startedAt.current) : undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        data?: { emailStatus: "SENT" | "FAILED" | "NOT_CONFIGURED" | "PENDING" };
        error?: { message?: string; fields?: Record<string, string[]> };
      };
      if (res.ok && json.ok && json.data) {
        setStatus({ kind: "stored", emailStatus: json.data.emailStatus });
        setFields((f) => ({ ...f, subject: "", message: "" }));
      } else if (res.status === 422 && json.error?.fields) {
        const fe: Errors = {};
        for (const [k, v] of Object.entries(json.error.fields)) fe[k as keyof Fields] = v[0];
        setErrors(fe);
        setStatus({ kind: "error", message: json.error.message ?? "Please check the highlighted fields." });
      } else {
        setStatus({ kind: "error", message: json.error?.message ?? "Your message could not be saved.", mailto: mailto() });
      }
    } catch {
      setStatus({ kind: "error", message: "Network error — your message was not sent.", mailto: mailto() });
    }
  }

  const sending = status.kind === "sending";
  const field = (key: keyof Fields) => ({
    id: `cf-${key}`,
    name: key,
    value: fields[key],
    onChange: update(key),
    "aria-invalid": !!errors[key],
    "aria-describedby": errors[key] ? `cf-${key}-err` : undefined,
  });
  const border = (key: keyof Fields) => (errors[key] ? "border-red-400/70" : "border-border hover:border-border-hover");
  const err = (key: keyof Fields) =>
    errors[key] ? (
      <p id={`cf-${key}-err`} className="mt-2 text-xs text-red-300">
        {errors[key]}
      </p>
    ) : null;

  return (
    <form noValidate onSubmit={onSubmit} className="relative rounded-2xl border border-border bg-surface/60 p-6 sm:p-8">
      <fieldset className="grid gap-2 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-4">
        <legend className="sr-only">Inquiry type</legend>
        <span className="text-sm font-medium text-foreground" aria-hidden="true">
          I&apos;m writing about
        </span>
        <div className="flex flex-wrap gap-2">
          {INQUIRIES.map((i) => (
            <label key={i.value} className="cursor-pointer">
              <input type="radio" name="inquiryType" value={i.value} checked={fields.inquiryType === i.value} onChange={update("inquiryType")} className="peer sr-only" />
              <span className="inline-flex rounded-full border border-border px-3.5 py-1.5 text-[13px] text-muted transition-colors peer-checked:border-accent peer-checked:bg-accent peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent hover:text-foreground">
                {i.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="cf-name" className="text-sm font-medium">
            Name
          </label>
          <input {...field("name")} autoComplete="name" placeholder="Your name" className={`${inputBase} h-12 ${border("name")}`} />
          {err("name")}
        </div>
        <div>
          <label htmlFor="cf-email" className="text-sm font-medium">
            Email
          </label>
          <input {...field("email")} type="email" autoComplete="email" placeholder="you@example.com" className={`${inputBase} h-12 ${border("email")}`} />
          {err("email")}
        </div>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div>
          <label htmlFor="cf-subject" className="text-sm font-medium">
            Subject
          </label>
          <input {...field("subject")} placeholder="What's it about?" className={`${inputBase} h-12 ${border("subject")}`} />
          {err("subject")}
        </div>
        <div>
          <label htmlFor="cf-relatedProjectSlug" className="text-sm font-medium">
            Related project <span className="text-subtle">(optional)</span>
          </label>
          <select {...field("relatedProjectSlug")} className={`${inputBase} h-12 ${border("relatedProjectSlug")}`}>
            <option value="">None</option>
            {projects.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-5">
        <label htmlFor="cf-message" className="text-sm font-medium">
          Message
        </label>
        <textarea {...field("message")} rows={6} placeholder="What are you building, or what would you like to discuss?" className={`${inputBase} resize-y py-3 leading-7 ${border("message")}`} />
        {err("message")}
      </div>

      {/* Honeypot — hidden from people and assistive tech */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Company
          <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={sending}
          className="inline-flex h-12 items-center gap-2 rounded-lg bg-accent px-6 text-sm font-semibold text-white transition-[background-color,transform] duration-200 hover:bg-accent-hover active:scale-[0.97] disabled:cursor-wait disabled:opacity-70"
        >
          {sending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Send className="size-4" aria-hidden="true" />}
          {sending ? "Sending…" : "Send message"}
        </button>
        <p className="text-xs text-subtle">Replies go to the email you enter.</p>
      </div>

      <div role="status" aria-live="polite">
        {status.kind === "stored" ? (
          <div className="mt-6 rounded-lg border border-emerald-400/25 bg-emerald-400/[0.06] p-4 text-sm leading-6 text-emerald-100">
            <p className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-300" aria-hidden="true" />
              <span>
                <strong className="font-semibold">Message received.</strong> It&apos;s saved and waiting in my inbox on this site.
              </span>
            </p>
            {status.emailStatus !== "SENT" ? (
              <p className="mt-2 flex items-start gap-2.5 text-emerald-100/80">
                <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {status.emailStatus === "NOT_CONFIGURED"
                  ? "Email notifications aren't switched on yet, so I'll see it the next time I check my dashboard."
                  : "The email notification couldn't be delivered, but your message is stored safely and I'll still see it."}
              </p>
            ) : (
              <p className="mt-2 pl-6.5 text-emerald-100/80">I&apos;ve also been notified by email.</p>
            )}
          </div>
        ) : null}
        {status.kind === "error" ? (
          <div className="mt-6 rounded-lg border border-red-400/25 bg-red-400/[0.06] p-4 text-sm leading-6 text-red-200">
            <p className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {status.message}
            </p>
            {status.mailto ? (
              <a href={status.mailto} className="mt-3 inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 font-semibold text-white hover:bg-accent-hover">
                <Mail className="size-4" aria-hidden="true" /> Send it by email instead
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
    </form>
  );
}
