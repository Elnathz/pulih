"use client";

import * as React from "react";
import { RoughHighlight } from "@/components/shared/rough-highlight";
import { cn } from "@/lib/utils";

const LINE1_PREFIX = "Masa depan ";
const LINE1_HIGHLIGHT = "bukan taruhan";
const LINE1_SUFFIX = ".";
const LINE2_TEXT = "Pulih tenang, satu langkah setiap hari.";

const HIGHLIGHT_START = LINE1_PREFIX.length;
const DOT_START = HIGHLIGHT_START + LINE1_HIGHLIGHT.length;
const LINE1_END = DOT_START + LINE1_SUFFIX.length;
const PAUSE_TICKS = 11;
const LINE2_START = LINE1_END + PAUSE_TICKS;
const TOTAL_STEPS = LINE2_START + LINE2_TEXT.length;
const TICK_MS = 52;

function TypewriterCaret({
  blinking,
  hidden,
}: {
  blinking?: boolean;
  hidden?: boolean;
}) {
  return (
    <span className="relative inline-block w-0 select-none">
      {"\u200B"}
      <span
        className={cn(
          "pointer-events-none absolute left-[1px] top-[0.1em] h-[0.82em] w-[2.5px] rounded-full bg-warm-cta transition-opacity duration-300",
          blinking && "motion-safe:animate-pulse",
          hidden && "opacity-0",
        )}
      />
    </span>
  );
}

function TypedSegment({
  text,
  start,
  step,
  showAll,
  showCaret,
  caretBlinking,
  hideCaret,
}: {
  text: string;
  start: number;
  step: number;
  showAll: boolean;
  showCaret: boolean;
  caretBlinking?: boolean;
  hideCaret?: boolean;
}) {
  const revealed = showAll
    ? text.length
    : Math.max(0, Math.min(text.length, step - start));
  const visible = text.slice(0, revealed);
  const remaining = text.slice(revealed);

  return (
    <>
      {visible}
      {showCaret ? (
        <TypewriterCaret blinking={caretBlinking} hidden={hideCaret} />
      ) : null}
      {remaining ? (
        <span className="select-none opacity-0">{remaining}</span>
      ) : null}
    </>
  );
}

function subscribeReducedMotion(onChange: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
}

function getReducedMotionClient(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServer(): boolean {
  return false;
}

/**
 * Typewriter reveal for the home hero headline with zero layout shift:
 * unrevealed characters reserve final line wrapping via `opacity-0` while
 * an `sr-only` span preserves the full headline immediately for assistive tech.
 */
export function HeroHeadlineTypewriter() {
  const reducedMotion = React.useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionClient,
    getReducedMotionServer,
  );
  const [step, setStep] = React.useState(0);
  const [caretVisible, setCaretVisible] = React.useState(true);

  React.useEffect(() => {
    if (reducedMotion || typeof window === "undefined") return;

    let current = 0;
    let hideTimerId: number | undefined;
    const intervalId = window.setInterval(() => {
      current += 1;
      setStep(current);
      if (current >= TOTAL_STEPS) {
        window.clearInterval(intervalId);
        hideTimerId = window.setTimeout(() => {
          setCaretVisible(false);
        }, 1100);
      }
    }, TICK_MS);

    return () => {
      window.clearInterval(intervalId);
      if (hideTimerId !== undefined) window.clearTimeout(hideTimerId);
    };
  }, [reducedMotion]);

  const doneTyping = reducedMotion || step >= TOTAL_STEPS;
  const line1Ready = reducedMotion || step >= LINE1_END;

  const activeSegment = doneTyping
    ? 3
    : step < HIGHLIGHT_START
      ? 0
      : step < DOT_START
        ? 1
        : step < LINE2_START
          ? 2
          : 3;

  return (
    <h1 className="font-display text-[1.2rem] font-bold leading-[1.24] tracking-[-0.025em] text-foreground sm:text-[2.75rem] sm:leading-[1.08] lg:text-[3.625rem] lg:leading-[1.05]">
      <span className="sr-only">
        {LINE1_PREFIX}
        {LINE1_HIGHLIGHT}
        {LINE1_SUFFIX} {LINE2_TEXT}
      </span>
      <span aria-hidden="true" className="block">
        <span className="block">
          <TypedSegment
            text={LINE1_PREFIX}
            start={0}
            step={step}
            showAll={reducedMotion}
            showCaret={!reducedMotion && activeSegment === 0}
          />
          <RoughHighlight
            type="underline"
            colorVar="--warm-cta"
            strokeWidth={3}
            padding={2}
            delayMs={60}
            when={line1Ready}
          >
            <TypedSegment
              text={LINE1_HIGHLIGHT}
              start={HIGHLIGHT_START}
              step={step}
              showAll={reducedMotion}
              showCaret={!reducedMotion && activeSegment === 1}
            />
          </RoughHighlight>
          <TypedSegment
            text={LINE1_SUFFIX}
            start={DOT_START}
            step={step}
            showAll={reducedMotion}
            showCaret={!reducedMotion && activeSegment === 2}
          />{" "}
        </span>
        <span className="mt-1.5 block sm:mt-0">
          <TypedSegment
            text={LINE2_TEXT}
            start={LINE2_START}
            step={step}
            showAll={reducedMotion}
            showCaret={!reducedMotion && activeSegment === 3}
            caretBlinking={step >= TOTAL_STEPS && caretVisible}
            hideCaret={step >= TOTAL_STEPS && !caretVisible}
          />
        </span>
      </span>
    </h1>
  );
}
