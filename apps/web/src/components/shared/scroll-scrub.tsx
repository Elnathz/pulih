"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface ScrollExpandStageProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * One-shot IntersectionObserver stage reveal replacing continuous scroll-scrub
 * listeners so dark showcase sections settle crisply with zero per-scroll reflow.
 */
export function ScrollExpandStage({
  children,
  className,
}: ScrollExpandStageProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = React.useState(true);

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof window === "undefined") return;
    if (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    if (typeof IntersectionObserver === "undefined") return;

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.98) {
      return;
    }

    setVisible(false);
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.06, rootMargin: "0px 0px -32px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={hostRef}
      className={cn(
        "transition-[opacity,transform] duration-500 ease-[var(--ease-pulih)]",
        visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
        className,
      )}
    >
      {children}
    </div>
  );
}

interface ParallaxImageFrameProps {
  children: React.ReactNode;
  className?: string;
  /** Retained for prop compatibility; image zoom is handled cleanly via CSS hover. */
  travel?: number;
}

/**
 * Zero-JS clipped media frame replacing continuous scroll parallax so card
 * grids stay smooth with zero scroll listeners or permanent GPU layers.
 */
export function ParallaxImageFrame({
  children,
  className,
}: ParallaxImageFrameProps) {
  return (
    <div className={cn("relative overflow-hidden", className)}>
      <div className="absolute inset-0">{children}</div>
    </div>
  );
}
