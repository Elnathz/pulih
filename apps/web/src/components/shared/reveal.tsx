"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface RevealProps {
  children: React.ReactNode;
  id?: string;
  className?: string;
  delayMs?: number;
  as?: "div" | "section" | "li";
}

/**
 * Progressive-enhancement one-shot scroll reveal.
 * Renders fully visible during SSR and when JS or motion is disabled; only
 * animates below-the-fold elements using transform and opacity without extra
 * React re-renders.
 */
export function Reveal({
  children,
  id,
  className,
  delayMs = 0,
  as = "div",
}: RevealProps) {
  const ref = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    const node = ref.current;
    if (!node || typeof window === "undefined") return;

    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion || typeof IntersectionObserver === "undefined") {
      return;
    }

    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      return;
    }

    node.classList.add("reveal-pending");

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            node.classList.remove("reveal-pending");
            node.classList.add("reveal-visible");
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -28px 0px" },
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      node.classList.remove("reveal-pending");
    };
  }, []);

  const clampedDelay = Math.max(0, Math.min(delayMs, 320));
  const style =
    clampedDelay > 0
      ? ({ "--reveal-delay": `${clampedDelay}ms` } as React.CSSProperties)
      : undefined;

  const mergedClassName = cn(className);

  if (as === "section") {
    return (
      <section
        id={id}
        ref={(el) => {
          ref.current = el;
        }}
        style={style}
        className={mergedClassName}
      >
        {children}
      </section>
    );
  }

  if (as === "li") {
    return (
      <li
        id={id}
        ref={(el) => {
          ref.current = el;
        }}
        style={style}
        className={mergedClassName}
      >
        {children}
      </li>
    );
  }

  return (
    <div
      id={id}
      ref={(el) => {
        ref.current = el;
      }}
      style={style}
      className={mergedClassName}
    >
      {children}
    </div>
  );
}
