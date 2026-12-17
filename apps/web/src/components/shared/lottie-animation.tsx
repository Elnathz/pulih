"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface LottieAnimationProps {
  animationData: Record<string, unknown>;
  loop?: boolean;
  /** Frame index shown when `prefers-reduced-motion: reduce` is active. */
  staticFrame?: number;
  className?: string;
  ariaLabel?: string;
}

/**
 * Pure-SVG Lottie player backed by `lottie-web/build/player/lottie_light`.
 * Runs fully locally without WASM or CDN requests, pauses offscreen via
 * IntersectionObserver, and holds a calm static frame under reduced motion.
 */
export function LottieAnimation({
  animationData,
  loop = true,
  staticFrame = 0,
  className,
  ariaLabel,
}: LottieAnimationProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof window === "undefined") return;

    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let cancelled = false;
    let observer: IntersectionObserver | undefined;
    let destroyAnim: (() => void) | undefined;

    async function mountLottie() {
      try {
        const lottieModule = await import(
          "lottie-web/build/player/lottie_light"
        );
        const lottie = lottieModule.default ?? lottieModule;
        if (cancelled || !containerRef.current) return;

        const anim = lottie.loadAnimation({
          container: containerRef.current,
          renderer: "svg",
          loop: reducedMotion ? false : loop,
          autoplay: !reducedMotion,
          animationData,
          rendererSettings: {
            preserveAspectRatio: "xMidYMid meet",
            progressiveLoad: false,
          },
        });

        if (reducedMotion) {
          anim.goToAndStop(staticFrame, true);
        } else if (loop && typeof IntersectionObserver !== "undefined") {
          observer = new IntersectionObserver(
            (entries) => {
              const visible = entries.some((entry) => entry.isIntersecting);
              if (visible) {
                anim.play();
              } else {
                anim.pause();
              }
            },
            { threshold: 0.1 },
          );
          observer.observe(containerRef.current);
        }

        destroyAnim = () => {
          anim.destroy();
        };
      } catch {
        // Non-browser test environments (jsdom without full SVG/canvas APIs)
        // gracefully skip Lottie rendering without throwing.
      }
    }

    void mountLottie();

    return () => {
      cancelled = true;
      observer?.disconnect();
      destroyAnim?.();
    };
  }, [animationData, loop, staticFrame]);

  return (
    <div
      ref={containerRef}
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      className={cn("shrink-0", className)}
    />
  );
}
