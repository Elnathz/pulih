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
 * Visibility-gated scroll-scrubbed stage reveal (scale 0.94 -> 1.0,
 * translateY 36px -> 0). Only updates while near the viewport so offscreen
 * sections incur zero per-scroll work.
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
    let inView = true;

    const reset = () => {
      inner.style.transform = "";
    };

    const update = () => {
      rafId = 0;
      if (!inView) return;
      if (prefersReducedMotion() || window.innerWidth < 768) {
        reset();
        return;
      }

      const rect = outer.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const raw = (vh * 0.96 - rect.top) / Math.max(1, vh * 0.72);
      const t = Math.max(0, Math.min(1, raw));
      const eased = 1 - Math.pow(1 - t, 3);
      const scale = 0.94 + eased * 0.06;
      const translateY = (1 - eased) * 36;

      inner.style.transform = `translate3d(0, ${Math.round(translateY * 10) / 10}px, 0) scale(${Math.round(scale * 1000) / 1000})`;
    };

    const schedule = () => {
      if (!inView || rafId !== 0) return;
      rafId = window.requestAnimationFrame(update);
    };

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          inView = entries.some((entry) => entry.isIntersecting);
          if (inView) schedule();
        },
        { rootMargin: "120px 0px" },
      );
      observer.observe(outer);
    }

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reset();
    };
  }, []);

  return (
    <div ref={outerRef} className={className}>
      <div ref={innerRef} className="origin-center">
        {children}
      </div>
    </div>
  );
}

interface ParallaxImageFrameProps {
  children: React.ReactNode;
  /** Maximum vertical travel in pixels (symmetric -travel/2 to +travel/2). */
  travel?: number;
  className?: string;
}

/**
 * Visibility-gated subtle vertical parallax inside an overflow-hidden frame.
 * Stays idle offscreen and disables on mobile/reduced-motion for 60fps scroll.
 */
export function ParallaxImageFrame({
  children,
  travel = 24,
  className,
}: ParallaxImageFrameProps) {
  const frameRef = React.useRef<HTMLDivElement | null>(null);
  const trackRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const frame = frameRef.current;
    const track = trackRef.current;
    if (!frame || !track || typeof window === "undefined") return;

    let rafId = 0;
    let inView = false;

    const reset = () => {
      track.style.transform = "";
    };

    const update = () => {
      rafId = 0;
      if (!inView) return;
      if (prefersReducedMotion() || window.innerWidth < 768) {
        reset();
        return;
      }

      const rect = frame.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const center = rect.top + rect.height / 2;
      const normalized = Math.max(-1, Math.min(1, (center - vh / 2) / (vh * 0.75)));
      const offset = Math.round(normalized * (travel / 2) * 10) / 10;

      track.style.transform = `translate3d(0, ${offset}px, 0) scale(1.08)`;
    };

    const schedule = () => {
      if (!inView || rafId !== 0) return;
      rafId = window.requestAnimationFrame(update);
    };

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          inView = entries.some((entry) => entry.isIntersecting);
          if (inView) schedule();
        },
        { rootMargin: "120px 0px" },
      );
      observer.observe(frame);
    } else {
      inView = true;
    }

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reset();
    };
  }, [travel]);

  return (
    <div ref={frameRef} className={cn("relative overflow-hidden", className)}>
      <div ref={trackRef} className="relative h-full w-full">
        {children}
      </div>
    </div>
  );
}
