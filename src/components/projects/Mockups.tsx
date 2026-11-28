import type { JSX } from "react";
import { Play, Search, ShoppingBag, Ticket, Users } from "lucide-react";

/**
 * Illustrative interface mockups built from each project's real description.
 * These are NOT screenshots — every preview is labelled as illustrative.
 */

function WindowChrome({ title, tone = "bg-[#0d0f16]" }: { title: string; tone?: string }) {
  return (
    <div className={`flex items-center gap-2 border-b border-white/[0.06] px-3 py-2 ${tone}`}>
      <span className="flex gap-1" aria-hidden="true">
        <span className="size-2 rounded-full bg-white/15" />
        <span className="size-2 rounded-full bg-white/15" />
        <span className="size-2 rounded-full bg-white/15" />
      </span>
      <span className="ml-2 font-mono text-[10px] text-white/40">{title}</span>
    </div>
  );
}

/* ------------------------------------------------------------ */
/* 01 — SignBridge: text in, sign-language video out             */
/* ------------------------------------------------------------ */
export function SignBridgeMock() {
  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0b1214] text-[11px] sm:text-xs">
      <WindowChrome title="signbridge — text to sign" tone="bg-[#0b1214]" />
      <div className="grid gap-4 p-4 sm:grid-cols-[1fr_1.15fr] sm:p-5">
        <div className="flex flex-col">
          <p className="font-mono text-[10px] tracking-[0.14em] text-[#5eead4] uppercase">Type a phrase</p>
          <div className="mt-2 rounded-lg border-2 border-[#5eead4]/50 bg-black/30 p-3 text-base leading-snug font-semibold text-white">
            Good morning
            <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 bg-[#5eead4]" />
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {["GOOD", "MORNING"].map((w, i) => (
              <span
                key={w}
                className={`rounded-md px-2 py-1 font-mono text-[10px] ${i === 0 ? "bg-[#5eead4] text-[#062a26]" : "border border-white/15 text-white/70"}`}
              >
                {w}
              </span>
            ))}
          </div>
          <span className="mt-auto hidden pt-4 font-mono text-[10px] text-white/40 sm:block">text → mapping → video</span>
        </div>
        <div className="flex flex-col">
          <div className="relative grid aspect-video place-items-center rounded-lg border border-white/10 bg-[radial-gradient(circle_at_50%_40%,#17302d,#0a1012_70%)]">
            <span className="grid size-11 place-items-center rounded-full bg-white/90 text-[#0b1214]">
              <Play className="size-5 translate-x-px" aria-hidden="true" />
            </span>
            <span className="absolute bottom-2 left-2 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[10px] text-white">clip 1 / 2 · GOOD</span>
            <span className="absolute top-2 right-2 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[10px] text-[#5eead4]">CC</span>
          </div>
          <div className="mt-3 flex gap-1.5" aria-hidden="true">
            <span className="h-1.5 flex-1 rounded-full bg-[#5eead4]" />
            <span className="h-1.5 flex-1 rounded-full bg-white/15" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ */
/* 02 — Inchi & Indi: editorial premium commerce                 */
/* ------------------------------------------------------------ */
const spiceProducts = [
  { name: "Chilli Oil", tone: "from-[#7a1f12] to-[#2a0d08]" },
  { name: "Schezwan Blend", tone: "from-[#8a4a12] to-[#2b1608]" },
  { name: "Five-Spice", tone: "from-[#4b3a1d] to-[#1a140a]" },
];

export function InchiIndiMock() {
  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#120d0a] text-[11px] sm:text-xs">
      <WindowChrome title="inchi & indi — shop" tone="bg-[#120d0a]" />
      <div className="p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-[0.32em] text-[#f3e3cf]">INCHI &amp; INDI</span>
          <span className="flex items-center gap-3 text-[#c9b49a]">
            <Search className="size-3.5" aria-hidden="true" />
            <span className="flex items-center gap-1">
              <ShoppingBag className="size-3.5" aria-hidden="true" />
              <span className="font-mono text-[10px]">2</span>
            </span>
          </span>
        </div>

        <div className="mt-6 grid items-end gap-4 sm:grid-cols-[1.1fr_1fr]">
          <p className="text-[clamp(1.4rem,3.2vw,2.3rem)] leading-[0.95] font-light tracking-[-0.03em] text-[#f6eadb]">
            Indo-Chinese
            <br />
            <span className="font-semibold text-[#e8833a]">spice,</span> curated.
          </p>
          <div className="flex flex-wrap gap-1.5 sm:justify-end" aria-hidden="true">
            {["All", "Oils", "Blends", "Sauces"].map((c, i) => (
              <span
                key={c}
                className={`rounded-full px-2.5 py-1 font-mono text-[10px] ${i === 0 ? "bg-[#f3e3cf] text-[#120d0a]" : "border border-[#f3e3cf]/20 text-[#c9b49a]"}`}
              >
                {c}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2.5 sm:gap-3">
          {spiceProducts.map((p, i) => (
            <div key={p.name} className="group/item">
              <div className={`relative aspect-[4/5] rounded-md bg-gradient-to-b ${p.tone}`}>
                <span className="absolute top-2 left-2 font-mono text-[9px] text-white/50">0{i + 1}</span>
                <span className="absolute inset-x-[30%] bottom-[18%] top-[30%] rounded-t-[40%] rounded-b-md border border-white/15 bg-white/[0.04]" />
              </div>
              <p className="mt-2 truncate text-[11px] font-medium text-[#f3e3cf]">{p.name}</p>
              <p className="font-mono text-[9px] text-[#c9b49a]/70">Add to cart +</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ */
/* 03 — Mayaverse: event discovery + registration                */
/* ------------------------------------------------------------ */
const events = [
  { name: "Hackathon", day: "Day 1", tag: "Coding" },
  { name: "Robo Wars", day: "Day 2", tag: "Robotics" },
];

export function MayaverseMock() {
  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0e0a18] text-[11px] sm:text-xs">
      <WindowChrome title="mayaverse — events" tone="bg-[#0e0a18]" />
      <div className="relative p-4 sm:p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 right-0 h-40 w-56 rounded-full bg-[#a855f7]/20 blur-3xl"
        />
        <div className="relative flex items-center justify-between">
          <span className="font-bold tracking-[0.2em] text-white">MAYAVERSE</span>
          <span className="rounded-full border border-[#c084fc]/40 px-2 py-0.5 font-mono text-[9px] text-[#d8b4fe]">Events</span>
        </div>
        <div className="relative mt-4 grid grid-cols-2 gap-2.5">
          {events.map((ev, i) => (
            <div
              key={ev.name}
              className={`rounded-lg border p-3 ${i === 0 ? "border-[#c084fc]/60 bg-[#2a1748]" : "border-white/10 bg-white/[0.03]"}`}
            >
              <div className="flex items-center justify-between font-mono text-[9px] text-[#d8b4fe]">
                <span>{ev.day}</span>
                <span>{ev.tag}</span>
              </div>
              <p className="mt-6 text-sm font-semibold text-white">{ev.name}</p>
              <span className="mt-2 inline-flex items-center gap-1 rounded bg-white px-2 py-1 text-[10px] font-semibold text-[#1a0f2e]">
                <Ticket className="size-3" aria-hidden="true" /> Register
              </span>
            </div>
          ))}
        </div>
        <div className="relative mt-3 flex items-center justify-between rounded-lg border border-white/10 bg-black/30 px-3 py-2.5">
          <span>
            <span className="block font-mono text-[9px] text-white/50">checkout</span>
            <span className="text-white">Hackathon · event pass</span>
          </span>
          <span className="rounded-md bg-[#3395ff] px-2.5 py-1.5 text-[10px] font-semibold text-white">Pay via Razorpay</span>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ */
/* 04 — Studio Portfolio: studio site + admin analytics          */
/* ------------------------------------------------------------ */
const bars = [34, 52, 41, 68, 57, 80, 63];

export function StudioMock() {
  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0b0d12] text-[11px] sm:text-xs">
      <WindowChrome title="studio — admin / dashboard" />
      <div className="grid grid-cols-[4.5rem_1fr] sm:grid-cols-[6rem_1fr]">
        <div className="space-y-1 border-r border-white/[0.06] p-2.5 font-mono text-[9px] text-white/45 sm:text-[10px]">
          <p className="rounded bg-white/[0.06] px-2 py-1 text-white">Overview</p>
          <p className="px-2 py-1">Projects</p>
          <p className="px-2 py-1">Leads</p>
        </div>
        <div className="p-3 sm:p-4">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-white">Overview</span>
            <span className="flex items-center gap-1 font-mono text-[9px] text-white/45">
              <Users className="size-3" aria-hidden="true" /> admin session
            </span>
          </div>
          <div className="mt-3 rounded-lg border border-white/[0.06] p-3">
            <p className="font-mono text-[9px] text-white/45">visits / week (sample)</p>
            <div className="mt-2 flex h-16 items-end gap-1.5" aria-hidden="true">
              {bars.map((h, i) => (
                <span
                  key={i}
                  className={`flex-1 rounded-sm ${i === 5 ? "bg-[#60a5fa]" : "bg-[#60a5fa]/25"}`}
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
          </div>
          <div className="mt-2.5 divide-y divide-white/[0.06] rounded-lg border border-white/[0.06]">
            {[
              ["Lead · website brief", "New"],
              ["Lead · brand project", "Contacted"],
            ].map(([n, s]) => (
              <div key={n} className="flex items-center justify-between px-3 py-2">
                <span className="truncate text-white/80">{n}</span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[9px] ${s === "New" ? "bg-[#60a5fa]/15 text-[#93c5fd]" : "bg-white/[0.06] text-white/50"}`}
                >
                  {s}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ */
/* 05 — C2C platform: role-based dashboards                      */
/* ------------------------------------------------------------ */
export function C2CMock() {
  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0b0e16] text-[11px] sm:text-xs">
      <WindowChrome title="marketplace — seller dashboard" />
      <div className="p-3 sm:p-4">
        <div className="flex gap-1.5" aria-hidden="true">
          {["customer", "seller", "admin"].map((r) => (
            <span
              key={r}
              className={`rounded-md px-2 py-1 font-mono text-[10px] ${r === "seller" ? "bg-[#4f7dff] text-white" : "border border-white/10 text-white/55"}`}
            >
              {r}/
            </span>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {["Products", "Orders", "Stock"].map((k) => (
            <div key={k} className="rounded-lg border border-white/[0.07] p-2.5">
              <p className="font-mono text-[9px] text-white/45">{k.toLowerCase()}</p>
              <span className="mt-2 block h-1.5 w-2/3 rounded-full bg-white/15" />
            </div>
          ))}
        </div>
        <div className="mt-2.5 divide-y divide-white/[0.06] rounded-lg border border-white/[0.06]">
          {[
            ["Listing · pending review", "moderation"],
            ["Order · placed", "orders"],
          ].map(([n, s]) => (
            <div key={n} className="flex items-center justify-between px-3 py-2">
              <span className="truncate text-white/80">{n}</span>
              <span className="rounded bg-[#4f7dff]/15 px-1.5 py-0.5 font-mono text-[9px] text-[#93b4ff]">{s}</span>
            </div>
          ))}
        </div>
        <p className="mt-2.5 font-mono text-[9px] text-white/40">JWT · access + refresh tokens</p>
      </div>
    </div>
  );
}

/** previewKey (stored on Project) → illustrative mockup component. */
export const MOCKUPS: Record<string, () => JSX.Element> = {
  signbridge: SignBridgeMock,
  "inchi-indi": InchiIndiMock,
  mayaverse: MayaverseMock,
  studio: StudioMock,
  c2c: C2CMock,
};
