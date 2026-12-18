"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type RoughAnnotationType = "underline" | "highlight" | "box" | "circle";

interface RoughHighlightProps {
  children: React.ReactNode;
  type?: RoughAnnotationType;
  /** CSS custom property name, e.g. "--warm-cta" or "--accent". */
  colorVar?: string;
  strokeWidth?: number;
  padding?: number;
  iterations?: number;
  animationDuration?: number;
  delayMs?: number;
  multiline?: boolean;
  when?: boolean;
  className?: string;
}

function resolveTokenColor(colorVar: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const value = window
    .getComputedStyle(document.documentElement)
    .getPropertyValue(colorVar)
    .trim();
  return value || fallback;
}

/**
 * Lightweight client wrapper over `rough-notation` (~3.8 KB gzipped).
 * Reads theme colors directly from `:root` tokens, draws on scroll entry via
 * IntersectionObserver, and falls back to an instant static stroke when
 * `prefers-reduced-motion: reduce` is active.
 */
export function RoughHighlight({
  children,
  type = "underline",
  colorVar = "--warm-cta",
  strokeWidth = 2.5,
  padding = 2,
  iterations = 2,
  animationDuration = 680,
  delayMs = 280,
  multiline = true,
  when = true,
  className,
}: RoughHighlightProps) {
  const ref = React.useRef<HTMLSpanElement | null>(null);

  React.useEffect(() => {
    const node = ref.current;
    if (!when || !node || typeof window === "undefined") return;

    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let cancelled = false;
    let timerId: number | undefined;
    let observer: IntersectionObserver | undefined;
    let cleanupAnnotation: (() => void) | undefined;

    async function mountAnnotation() {
      try {
        const { annotate } = await import("rough-notation");
        if (cancelled || !ref.current) return;

        const color = resolveTokenColor(colorVar, "currentColor");
        const annotation = annotate(ref.current, {
          type,
          color,
          strokeWidth,
          padding,
          iterations,
          multiline,
          animate: !reducedMotion,
          animationDuration: reducedMotion ? 0 : animationDuration,
        });

        cleanupAnnotation = () => {
          annotation.remove();
        };

        const triggerShow = () => {
          if (cancelled) return;
          if (reducedMotion || delayMs <= 0) {
            annotation.show();
            return;
          }
          timerId = window.setTimeout(() => {
            if (!cancelled) annotation.show();
          }, delayMs);
        };

        if (typeof IntersectionObserver === "undefined") {
          triggerShow();
          return;
        }

        observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              triggerShow();
              observer?.disconnect();
            }
          },
          { threshold: 0.3 },
        );
        observer.observe(ref.current);
      } catch {
        // Non-browser test environments skip annotation without failing render.
      }
    }

    void mountAnnotation();

    return () => {
      cancelled = true;
      if (timerId !== undefined) window.clearTimeout(timerId);
      observer?.disconnect();
      cleanupAnnotation?.();
    };
  }, [
    animationDuration,
    colorVar,
    delayMs,
    iterations,
    multiline,
    padding,
    strokeWidth,
    type,
    when,
  ]);

  return (
    <span ref={ref} className={cn("inline", className)}>
      {children}
    </span>
  );
}
