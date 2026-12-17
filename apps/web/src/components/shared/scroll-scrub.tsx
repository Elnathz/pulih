"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

interface ScrollExpandStageProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Scroll-scrubbed architectural stage reveal (scale 0.94 -> 1.0, translateY 44px -> 0)
 * so dark showcase sections expand crisply into view as the user scrolls.
 */
export function ScrollExpandStage({
  children,
  className,
}: ScrollExpandStageProps) {
  const outerRef = React.useRef<HTMLDivElement | null>(null);
  const innerRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner || typeof window === "undefined") return;

    let rafId = 0;

    const reset = () => {
      inner.style.transform = "";
      inner.style.willChange = "";
    };

    const update = () => {
      rafId = 0;
      if (prefersReducedMotion() || window.innerWidth < 768) {
        reset();
        return;
      }

      const rect = outer.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // Progress 0 when top enters bottom of viewport, 1 when top reaches 26% from top.
      const raw = (vh * 0.96 - rect.top) / Math.max(1, vh * 0.72);
      const t = Math.max(0, Math.min(1, raw));
      const eased = 1 - Math.pow(1 - t, 3);
      const scale = 0.94 + eased * 0.06;
      const translateY = (1 - eased) * 44;

      inner.style.willChange = "transform";
      inner.style.transform = `translate3d(0, ${Math.round(translateY * 10) / 10}px, 0) scale(${Math.round(scale * 1000) / 1000})`;
    };

    const schedule = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reset();
    };
  }, []);

  return (
    <div ref={outerRef} className={cn(className)}>
      <div ref={innerRef} className="origin-top">
        {children}
      </div>
    </div>
  );
}

interface ParallaxImageFrameProps {
  children: React.ReactNode;
  className?: string;
  /** Vertical image glide inside frame (px). Defaults to 20. */
  travel?: number;
}

/**
 * Image-inside-frame scroll parallax (bbf.com editorial signature): the frame
 * stays stationary while the scaled photo glides smoothly inside on scroll.
 */
export function ParallaxImageFrame({
  children,
  className,
  travel = 20,
}: ParallaxImageFrameProps) {
  const frameRef = React.useRef<HTMLDivElement | null>(null);
  const mediaRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const frame = frameRef.current;
    const media = mediaRef.current;
    if (!frame || !media || typeof window === "undefined") return;

    let rafId = 0;

    const reset = () => {
      media.style.transform = "";
      media.style.willChange = "";
    };

    const update = () => {
      rafId = 0;
      if (prefersReducedMotion() || window.innerWidth < 768) {
        reset();
        return;
      }

      const rect = frame.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      if (rect.bottom < -vh * 0.25 || rect.top > vh * 1.25) return;

      const center = rect.top + rect.height * 0.5;
      const normalized = Math.max(
        -1,
        Math.min(1, (center - vh * 0.5) / (vh * 0.65)),
      );
      const offsetY = Math.round(normalized * travel * 10) / 10;

      media.style.willChange = "transform";
      media.style.transform = `translate3d(0, ${offsetY}px, 0) scale(1.14)`;
    };

    const schedule = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reset();
    };
  }, [travel]);

  return (
    <div ref={frameRef} className={cn("relative overflow-hidden", className)}>
      <div ref={mediaRef} className="absolute inset-0">
        {children}
      </div>
    </div>
  );
}
