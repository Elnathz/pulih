"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface ParallaxLayerProps {
  children?: React.ReactNode;
  className?: string;
  /**
   * Peak vertical travel in pixels across the viewport sweep (from -speed to +speed).
   * Positive values lag behind scroll; negative values drift slightly ahead.
   */
  speed?: number;
  /** Disable parallax below this viewport width (px). Defaults to 768 (md). */
  minWidth?: number;
  /** Decorative layers can stay hidden from assistive tech. */
  ariaHidden?: boolean;
}

/**
 * Lightweight GPU-only scroll parallax (`translate3d` via rAF, 0 React re-renders).
 * Automatically turns off under `prefers-reduced-motion: reduce` and on mobile
 * viewports so scrolling remains calm, accessible, and 60fps.
 */
export function ParallaxLayer({
  children,
  className,
  speed = 18,
  minWidth = 768,
  ariaHidden,
}: ParallaxLayerProps) {
  const ref = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const node = ref.current;
    if (!node || typeof window === "undefined" || speed === 0) return;

    const motionQuery =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    let rafId = 0;
    let lastOffsetY = 0;

    const resetTransform = () => {
      lastOffsetY = 0;
      node.style.transform = "";
      node.style.willChange = "";
    };

    const update = () => {
      rafId = 0;
      if (motionQuery?.matches || window.innerWidth < minWidth) {
        resetTransform();
        return;
      }

      const rect = node.getBoundingClientRect();
      const unshiftedTop = rect.top - lastOffsetY;
      const unshiftedBottom = rect.bottom - lastOffsetY;
      const vh = window.innerHeight || 1;
      // Skip off-screen work with a generous buffer so entrance stays smooth.
      if (unshiftedBottom < -vh * 0.4 || unshiftedTop > vh * 1.4) {
        return;
      }

      const elementCenter = unshiftedTop + rect.height * 0.5;
      const viewportCenter = vh * 0.5;
      const normalized = Math.max(
        -1,
        Math.min(1, (elementCenter - viewportCenter) / (vh * 0.65)),
      );
      const offsetY = Math.round(normalized * speed * 10) / 10;

      lastOffsetY = offsetY;
      node.style.willChange = "transform";
      node.style.transform = `translate3d(0, ${offsetY}px, 0)`;
    };

    const schedule = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    motionQuery?.addEventListener("change", schedule);

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      motionQuery?.removeEventListener("change", schedule);
      resetTransform();
    };
  }, [speed, minWidth]);

  return (
    <div
      ref={ref}
      aria-hidden={ariaHidden || undefined}
      className={cn(className)}
    >
      {children}
    </div>
  );
}
