import type { CSSProperties } from "react";

/** Stagger offset (ms) for `[data-reveal]` elements. */
export const revealDelay = (ms: number) => ({ "--reveal-delay": ms }) as CSSProperties;
