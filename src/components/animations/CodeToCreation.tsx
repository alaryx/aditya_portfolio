"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ArrowRight, Check, RotateCcw } from "lucide-react";

/* ------------------------------------------------------------------ */
/* Source code shown in the editor                                     */
/* ------------------------------------------------------------------ */

type TokenType = "kw" | "id" | "str" | "punct" | "plain" | "prop" | "tag";
type FragId = "layout" | "data" | "list" | "action";
type Token = { t: string; c: TokenType; frag?: FragId };

const CODE: Token[][] = [
  [{ t: "const", c: "kw" }, { t: " " , c: "plain" }, { t: "developer", c: "id" }, { t: " = {", c: "punct" }],
  [{ t: "  name", c: "prop" }, { t: ": ", c: "punct" }, { t: '"Aditya Kumar Singh"', c: "str", frag: "data" }, { t: ",", c: "punct" }],
  [{ t: "  role", c: "prop" }, { t: ": ", c: "punct" }, { t: '"Full-Stack Developer"', c: "str" }, { t: ",", c: "punct" }],
  [
    { t: "  focus", c: "prop" },
    { t: ": ", c: "punct" },
    { t: "[", c: "punct", frag: "list" },
    { t: '"Engineering"', c: "str", frag: "list" },
    { t: ", ", c: "punct", frag: "list" },
    { t: '"Design"', c: "str", frag: "list" },
    { t: ", ", c: "punct", frag: "list" },
    { t: '"Innovation"', c: "str", frag: "list" },
    { t: "]", c: "punct", frag: "list" },
  ],
  [{ t: "};", c: "punct" }],
  [],
  [{ t: "function", c: "kw" }, { t: " ", c: "plain" }, { t: "createExperience", c: "id", frag: "layout" }, { t: "() {", c: "punct" }],
  [{ t: "  return", c: "kw" }, { t: " ", c: "plain" }, { t: "<DigitalProduct />", c: "tag", frag: "action" }, { t: ";", c: "punct" }],
  [{ t: "}", c: "punct" }],
];

const PLAIN_SOURCE = CODE.map((line) => line.map((tok) => tok.t).join("")).join("\n");

const tokenColor: Record<TokenType, string> = {
  kw: "text-[var(--syn-keyword)]",
  id: "text-[var(--syn-ident)]",
  str: "text-[var(--syn-string)]",
  punct: "text-[var(--syn-punct)]",
  plain: "text-[var(--syn-plain)]",
  prop: "text-[var(--syn-plain)]",
  tag: "text-[var(--syn-tag)]",
};

/** Component fragments: what each piece of code becomes. Order = build order. */
const FRAGMENTS: { id: FragId; label: string; kind: string }[] = [
  { id: "layout", label: "<Layout />", kind: "logic" },
  { id: "data", label: "{data.name}", kind: "data" },
  { id: "list", label: "focus.map()", kind: "list" },
  { id: "action", label: "<Button />", kind: "ui" },
];

const FOCUS = [
  { name: "Engineering", detail: "APIs, auth and data models" },
  { name: "Design", detail: "Hierarchy, type and motion" },
  { name: "Innovation", detail: "Ideas shipped as products" },
];

/** Group consecutive tokens sharing a fragment id so a fragment is one element. */
function groupLine(line: Token[]) {
  const groups: { frag?: FragId; tokens: Token[] }[] = [];
  for (const tok of line) {
    const last = groups[groups.length - 1];
    if (last && tok.frag && last.frag === tok.frag) last.tokens.push(tok);
    else groups.push({ frag: tok.frag, tokens: [tok] });
  }
  return groups;
}

function Chars({ text }: { text: string }) {
  return (
    <>
      {Array.from(text).map((ch, i) => (
        <span key={i} data-ch="">
          {ch}
        </span>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

const FULL_LAYOUT_MIN_WIDTH = 520;

export default function CodeToCreation() {
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(0);
  const [activeFocus, setActiveFocus] = useState(0);

  useEffect(() => {
    const stage = stageRef.current;
    const root = rootRef.current;
    if (!stage || !root) return;

    const setDone = (value: boolean) => (root.dataset.done = String(value));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setDone(true);
      return;
    }

    setDone(false);
    const full = stage.offsetWidth >= FULL_LAYOUT_MIN_WIDTH;
    const q = gsap.utils.selector(stage);

    const ctx = gsap.context(() => {
      const editor = q<HTMLElement>("[data-editor]")[0];
      const product = q<HTMLElement>("[data-product]")[0];
      const caret = q<HTMLElement>("[data-caret]")[0];
      const codeBox = q<HTMLElement>("[data-code]")[0];
      const chars = q<HTMLElement>("[data-ch]");
      const frags = q<HTMLElement>("[data-frag]");
      const slotFrames = q<HTMLElement>("[data-slot-frame]");
      const slotContents = q<HTMLElement>("[data-slot-content]");
      const status = q<HTMLElement>("[data-status]");

      const stageRect = () => stage.getBoundingClientRect();

      /* ---------- initial state ---------- */
      chars.forEach((c) => (c.style.opacity = "0"));
      gsap.set(caret, { autoAlpha: 1, x: 0, y: 0 });
      gsap.set(product, { autoAlpha: 0, y: 28 });
      gsap.set(slotContents, { autoAlpha: 0 });
      gsap.set(slotFrames, { autoAlpha: 0 });
      gsap.set(status, { autoAlpha: 0 });

      const centerX = () => (stage.offsetWidth - editor.offsetWidth) / 2;
      const centerY = () => Math.max(0, (stage.offsetHeight - editor.offsetHeight) / 2 - editor.offsetTop);

      if (full) {
        gsap.set(editor, { autoAlpha: 0, x: centerX(), y: centerY() + 14 });
      } else {
        gsap.set(editor, { autoAlpha: 0, y: 14 });
      }

      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        onComplete: () => setDone(true),
      });

      /* ---------- Stage 1: the code is written ---------- */
      tl.to(editor, { autoAlpha: 1, y: full ? centerY() : 0, duration: 0.6 });

      const counter = { n: 0 };
      let shown = 0;
      const placeCaret = (index: number) => {
        const ch = chars[index];
        if (!ch) return;
        gsap.set(caret, { x: ch.offsetLeft + ch.offsetWidth, y: ch.offsetTop - codeBox.offsetTop });
      };
      tl.to(
        counter,
        {
          n: chars.length,
          duration: chars.length * (full ? 0.0105 : 0.008),
          ease: "none",
          onUpdate: () => {
            const target = Math.floor(counter.n);
            for (; shown < target; shown++) chars[shown].style.opacity = "1";
            placeCaret(shown - 1);
          },
        },
        "-=0.15",
      );

      /* highlight the fragments that are about to become components */
      tl.to(frags, { backgroundColor: "rgba(79,125,255,0.16)", boxShadow: "0 0 0 1px rgba(79,125,255,0.35)", duration: 0.35, stagger: 0.08 }, "+=0.25");

      if (full) {
        const chipEls = FRAGMENTS.map((f) => q<HTMLElement>(`[data-chip="${f.id}"]`)[0]);
        const columnWidths = chipEls.map((chip) => chip.offsetWidth); // CSS column width, read before any tween
        const tree = q<HTMLElement>("[data-tree]");
        const fragEl = (id: FragId) => q<HTMLElement>(`[data-frag="${id}"]`)[0];
        const slotEl = (id: FragId) => q<HTMLElement>(`[data-slot="${id}"]`)[0];

        /* ---------- Stage 2: code becomes components ---------- */
        tl.addLabel("extract", "+=0.15");
        tl.to(editor, { x: 0, y: 0, duration: 1, ease: "power3.inOut" }, "extract");
        tl.to(caret, { autoAlpha: 0, duration: 0.2 }, "extract");

        FRAGMENTS.forEach((f, i) => {
          const chip = chipEls[i];
          const src = chip.querySelector<HTMLElement>("[data-chip-src]");
          const label = chip.querySelector<HTMLElement>("[data-chip-label]");
          const tick = chip.querySelector<HTMLElement>("[data-chip-tick]");
          const at = `extract+=${0.12 * i}`;

          tl.fromTo(
            chip,
            {
              autoAlpha: 1,
              x: () => fragEl(f.id).getBoundingClientRect().left - stageRect().left - chip.offsetLeft,
              y: () => fragEl(f.id).getBoundingClientRect().top - stageRect().top - chip.offsetTop,
              width: () => fragEl(f.id).getBoundingClientRect().width,
              height: () => fragEl(f.id).getBoundingClientRect().height,
            },
            { x: 0, y: 0, width: columnWidths[i], height: 32, duration: 1, ease: "power3.inOut", immediateRender: false },
            at,
          );
          tl.fromTo(src, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.3, immediateRender: false }, `${at}+=0.35`);
          tl.fromTo(label, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, immediateRender: false }, `${at}+=0.45`);
          tl.fromTo(tick, { scaleX: 0 }, { scaleX: 1, duration: 0.3, immediateRender: false }, `${at}+=0.8`);
        });
        tl.fromTo(tree, { autoAlpha: 0, scaleY: 0 }, { autoAlpha: 1, scaleY: 1, duration: 0.6, transformOrigin: "50% 0%", immediateRender: false }, "extract+=0.55");
        tl.to(frags, { backgroundColor: "rgba(79,125,255,0)", boxShadow: "0 0 0 1px rgba(79,125,255,0)", duration: 0.4 }, "extract+=0.9");

        /* ---------- Stage 3: components assemble ---------- */
        tl.addLabel("assemble", "+=0.35");
        tl.to(product, { autoAlpha: 1, y: 0, duration: 0.6 }, "assemble");
        tl.to(slotFrames, { autoAlpha: 1, duration: 0.4, stagger: 0.05 }, "assemble+=0.15");
        tl.to(tree, { autoAlpha: 0, duration: 0.4 }, "assemble+=0.5");

        FRAGMENTS.forEach((f, i) => {
          const chip = chipEls[i];
          const label = chip.querySelector<HTMLElement>("[data-chip-label]");
          const tick = chip.querySelector<HTMLElement>("[data-chip-tick]");
          const at = `assemble+=${0.75 + 0.3 * i}`;
          const slot = slotEl(f.id);
          const frame = slot.querySelector<HTMLElement>("[data-slot-frame]");
          const content = slot.querySelector<HTMLElement>("[data-slot-content]");

          tl.to(tick, { autoAlpha: 0, duration: 0.15 }, at);
          tl.to(
            chip,
            {
              x: () => slot.getBoundingClientRect().left - stageRect().left - chip.offsetLeft,
              y: () => slot.getBoundingClientRect().top - stageRect().top - chip.offsetTop,
              width: () => slot.getBoundingClientRect().width,
              height: () => slot.getBoundingClientRect().height,
              borderColor: "rgba(79,125,255,0.7)",
              duration: 0.75,
              ease: "power3.inOut",
            },
            at,
          );
          tl.to(label, { autoAlpha: 0, duration: 0.2 }, `${at}+=0.55`);
          tl.to(content, { autoAlpha: 1, duration: 0.35 }, `${at}+=0.6`);
          tl.to(chip, { autoAlpha: 0, duration: 0.35 }, `${at}+=0.65`);
          tl.to(frame, { autoAlpha: 0, duration: 0.35 }, `${at}+=0.65`);
        });
      } else {
        /* ---------- Simplified (narrow screens): code → product ---------- */
        tl.addLabel("assemble", "+=0.2");
        tl.to(caret, { autoAlpha: 0, duration: 0.2 }, "assemble");
        tl.to(product, { autoAlpha: 1, y: 0, duration: 0.6 }, "assemble");
        tl.to(slotFrames, { autoAlpha: 1, duration: 0.3, stagger: 0.05 }, "assemble+=0.1");
        tl.to(frags, { backgroundColor: "rgba(79,125,255,0)", boxShadow: "0 0 0 1px rgba(79,125,255,0)", duration: 0.4 }, "assemble+=0.3");
        tl.to(slotContents, { autoAlpha: 1, duration: 0.4, stagger: 0.14 }, "assemble+=0.45");
        tl.to(slotFrames, { autoAlpha: 0, duration: 0.4, stagger: 0.14 }, "assemble+=0.5");
      }

      /* ---------- Stage 4: product reveal ---------- */
      tl.to(status, { autoAlpha: 1, duration: 0.4 }, "+=0.05");

      // If the layout changes mid-build, skip to the finished product instead of measuring stale positions.
      let lastWidth = stage.offsetWidth;
      const ro = new ResizeObserver(() => {
        if (Math.abs(stage.offsetWidth - lastWidth) > 24 && tl.isActive()) tl.progress(1);
        lastWidth = stage.offsetWidth;
      });
      ro.observe(stage);

      return () => ro.disconnect();
    }, stage);

    return () => {
      ctx.revert();
      stage.querySelectorAll<HTMLElement>("[data-ch]").forEach((c) => (c.style.opacity = ""));
    };
  }, [run]);

  return (
    <div ref={rootRef} className="relative">
      <p className="sr-only">
        Illustration: a code editor types a small React component describing Aditya, then its pieces become interface components that
        assemble into a working product preview.
      </p>
      <pre className="sr-only">{PLAIN_SOURCE}</pre>

      <div
        ref={stageRef}
        className="stage relative mx-auto aspect-[1/1.42] w-full max-w-[620px] min-[520px]:aspect-[1/0.94]"
      >
        {/* ---------------- Editor ---------------- */}
        <div
          data-editor=""
          data-hero-hidden=""
          aria-hidden="true"
          className="stage-editor absolute top-0 left-0 overflow-hidden rounded-xl border border-border bg-surface shadow-[0_24px_60px_-28px_rgba(0,0,0,0.8)]"
        >
          <div className="flex items-center gap-3 border-b border-border bg-elevated/60 px-3.5 py-2.5">
            <span className="flex gap-1.5">
              <span className="size-2.5 rounded-full bg-[#3a3d4d]" />
              <span className="size-2.5 rounded-full bg-[#3a3d4d]" />
              <span className="size-2.5 rounded-full bg-[#3a3d4d]" />
            </span>
            <span className="font-mono text-[11px] text-muted">
              developer<span className="text-subtle">.tsx</span>
            </span>
          </div>
          <div data-code="" className="stage-code relative flex px-1 py-3.5 font-mono whitespace-pre">
            <div className="select-none pr-3 pl-2.5 text-right text-[#3f4252]">
              {CODE.map((_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
            <div className="relative">
              {CODE.map((line, li) => (
                <div key={li} className="min-h-[1.75em]">
                  {groupLine(line).map((group, gi) => {
                    const inner = group.tokens.map((tok, ti) => (
                      <span key={ti} className={tokenColor[tok.c]}>
                        <Chars text={tok.t} />
                      </span>
                    ));
                    return group.frag ? (
                      <span key={gi} data-frag={group.frag} className="-mx-0.5 rounded-[3px] px-0.5">
                        {inner}
                      </span>
                    ) : (
                      <Fragment key={gi}>{inner}</Fragment>
                    );
                  })}
                </div>
              ))}
              <span
                data-caret=""
                className="caret pointer-events-none absolute top-[0.25em] left-0 opacity-0"
              />
            </div>
          </div>
        </div>

        {/* ---------------- Component tree (stage 2, wide layout only) ---------------- */}
        <div data-tree="" aria-hidden="true" className="invisible absolute top-[7%] left-[74%] hidden h-[50%] @min-[520px]:block">
          <span className="absolute -top-0.5 left-0 font-mono text-[11px] whitespace-nowrap text-sky">&lt;App /&gt;</span>
          <span className="absolute top-6 bottom-0 left-[calc(1%+6px)] w-px bg-border-hover" />
        </div>
        {FRAGMENTS.map((f, i) => (
          <div
            key={f.id}
            data-chip={f.id}
            aria-hidden="true"
            className="invisible absolute left-[calc(75%+14px)] hidden h-8 w-[calc(25%-14px)] rounded-md border border-border-hover bg-elevated @min-[520px]:block"
            style={{ top: `${16 + i * 12}%` }}
          >
            <span
              data-chip-tick=""
              className="absolute top-1/2 -left-[calc(14px-0.06rem)] h-px w-[12px] origin-left bg-border-hover"
            />
            <span data-chip-src="" className="absolute inset-0 flex items-center overflow-hidden px-1 font-mono text-[11px] whitespace-nowrap text-[var(--syn-string)]">
              {f.id === "layout" ? "createExperience" : f.id === "action" ? "<DigitalProduct />" : f.id === "list" ? "[…]" : '"Aditya…"'}
            </span>
            <span data-chip-label="" className="absolute inset-0 flex items-center gap-2 overflow-hidden px-2.5 whitespace-nowrap">
              <span className="size-1.5 shrink-0 rounded-full bg-accent" />
              <span className="font-mono text-[11px] text-foreground">{f.label}</span>
              <span className="ml-auto hidden font-mono text-[9px] text-subtle uppercase @min-[600px]:inline">{f.kind}</span>
            </span>
          </div>
        ))}

        {/* ---------------- Product ---------------- */}
        <div
          data-product=""
          data-hero-hidden=""
          className="stage-product stage-ui absolute right-0 bottom-0 overflow-hidden rounded-xl border border-border-hover bg-[#0d0f16] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9),0_0_0_1px_rgba(79,125,255,0.06)]"
        >
          <div className="flex items-center gap-3 border-b border-border px-3.5 py-2.5">
            <span className="flex gap-1.5" aria-hidden="true">
              <span className="size-2.5 rounded-full bg-[#3a3d4d]" />
              <span className="size-2.5 rounded-full bg-[#3a3d4d]" />
              <span className="size-2.5 rounded-full bg-[#3a3d4d]" />
            </span>
            <span className="mx-auto rounded-md bg-surface px-3 py-1 font-mono text-[10px] text-subtle">
              localhost:3000
            </span>
            <span className="w-[42px]" aria-hidden="true" />
          </div>

          <div className="space-y-[0.9em] p-[1.3em]">
            {/* layout → navigation */}
            <Slot id="layout">
              <div className="flex items-center justify-between rounded-md px-[0.4em] py-[0.35em]">
                <span className="font-mono text-[1.05em] font-medium text-foreground">
                  AKS<span className="text-accent">.</span>
                </span>
                <span className="flex gap-[1.2em] text-muted">
                  <span className="text-foreground">Work</span>
                  <span>Stack</span>
                  <span>Contact</span>
                </span>
              </div>
            </Slot>

            {/* data → header */}
            <Slot id="data">
              <div className="px-[0.4em] py-[0.3em]">
                <p className="font-mono text-[0.85em] text-subtle">data.name</p>
                <p className="mt-[0.25em] text-[1.85em] leading-tight font-semibold tracking-tight text-foreground">
                  Aditya Kumar Singh
                </p>
                <p className="mt-[0.2em] text-[1.05em] text-muted">
                  Full-Stack Developer<span className="text-subtle"> · CS @ BIT Jaipur</span>
                </p>
              </div>
            </Slot>

            {/* list → interactive cards */}
            <Slot id="list">
              <div>
                <div className="grid grid-cols-3 gap-[0.6em]" role="group" aria-label="Focus areas">
                  {FOCUS.map((item, i) => {
                    const active = i === activeFocus;
                    return (
                      <button
                        key={item.name}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setActiveFocus(i)}
                        className={`rounded-lg border p-[0.75em] text-left transition-colors duration-200 ${
                          active
                            ? "border-accent/60 bg-accent-soft/70"
                            : "border-border bg-surface hover:border-border-hover"
                        }`}
                      >
                        <span className={`block font-mono text-[0.8em] ${active ? "text-accent" : "text-subtle"}`}>
                          0{i + 1}
                        </span>
                        <span className="mt-[0.5em] block font-semibold text-foreground">{item.name}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-[0.6em] px-[0.2em] font-mono text-[0.85em] text-muted" aria-live="polite">
                  <span className="text-accent">→</span> {FOCUS[activeFocus].detail}
                </p>
              </div>
            </Slot>

            {/* DigitalProduct → action */}
            <Slot id="action">
              <div className="flex items-center justify-between gap-[0.8em] px-[0.2em] py-[0.2em]">
                <Link
                  href="/projects"
                  className="inline-flex items-center gap-[0.5em] rounded-md bg-accent px-[1em] py-[0.65em] font-semibold text-white transition-colors hover:bg-accent-hover"
                >
                  View projects <ArrowRight className="size-[1.1em]" aria-hidden="true" />
                </Link>
                <span data-status="" className="inline-flex items-center gap-[0.4em] font-mono text-[0.85em] text-[var(--syn-string)]">
                  <Check className="size-[1.1em]" aria-hidden="true" /> compiled
                </span>
              </div>
            </Slot>
          </div>
        </div>
      </div>

      {/* caption + replay */}
      <div className="mx-auto mt-4 flex max-w-[620px] items-center justify-between gap-4 font-mono text-[11px] text-subtle">
        <span><span className="hidden sm:inline">fig.01 — </span>code → components → product</span>
        <button
          type="button"
          onClick={() => setRun((r) => r + 1)}
          className="replay-btn inline-flex shrink-0 items-center whitespace-nowrap gap-1.5 rounded-md px-2 py-1 transition-colors hover:text-foreground"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" /> Replay build
        </button>
      </div>
    </div>
  );
}

function Slot({ id, children }: { id: FragId; children: ReactNode }) {
  return (
    <div data-slot={id} className="relative">
      <div
        data-slot-frame=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-md border border-dashed border-border-hover opacity-0"
      >
        <span className="absolute -top-[0.7em] left-[0.6em] bg-[#0d0f16] px-1 font-mono text-[0.8em] text-subtle">
          {FRAGMENTS.find((f) => f.id === id)?.label}
        </span>
      </div>
      <div data-slot-content="">{children}</div>
    </div>
  );
}
