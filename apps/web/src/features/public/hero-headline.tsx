"use client";

import { RoughHighlight } from "@/components/shared/rough-highlight";

const LINE1_PREFIX = "Masa depan ";
const LINE1_HIGHLIGHT = "bukan taruhan";
const LINE1_SUFFIX = ".";
const LINE2_TEXT = "Pulih tenang, satu langkah setiap hari.";

/**
 * Home hero headline: renders full visible text from initial HTML/SSR so
 * no-JS environments and LCP paint immediately without hiding copy, accented
 * by a subtle hand-drawn underline on "bukan taruhan".
 */
export function HeroHeadlineTypewriter() {
  return (
    <h1 className="font-display text-[1.2rem] font-bold leading-[1.24] tracking-[-0.025em] text-foreground sm:text-[2.75rem] sm:leading-[1.08] lg:text-[3.625rem] lg:leading-[1.05]">
      <span className="block">
        {LINE1_PREFIX}
        <RoughHighlight
          type="underline"
          colorVar="--warm-cta"
          strokeWidth={3}
          padding={2}
          delayMs={180}
        >
          {LINE1_HIGHLIGHT}
        </RoughHighlight>
        {LINE1_SUFFIX}{" "}
      </span>
      <span className="mt-1.5 block sm:mt-0">{LINE2_TEXT}</span>
    </h1>
  );
}
