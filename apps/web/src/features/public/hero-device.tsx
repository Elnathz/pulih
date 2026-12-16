"use client";

import * as React from "react";
import Image from "next/image";
import { MoveHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import HeroPhone3D from "./hero-phone-3d";

type HeroStageMode = "pending" | "3d" | "fallback";

function subscribeReducedMotion(onChange: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
}

function getHeroStageClient(): HeroStageMode {
  if (typeof window === "undefined") return "pending";
  if (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return "fallback";
  }
  return typeof window.WebGLRenderingContext !== "undefined"
    ? "3d"
    : "fallback";
}

function getHeroStageServer(): HeroStageMode {
  return "pending";
}

interface HeroDeviceProps {
  className?: string;
}

/**
 * Hero phone stage: avoids flashing a flat 2D phone during SSR/hard reload on
 * WebGL browsers by rendering a quiet stage placeholder until Three.js is
 * ready, and falling back cleanly to the static phone only when reduced-motion
 * is requested or WebGL is unavailable.
 */
export function HeroDevice({ className }: HeroDeviceProps) {
  const stageMode = React.useSyncExternalStore(
    subscribeReducedMotion,
    getHeroStageClient,
    getHeroStageServer,
  );
  const [ready3d, setReady3d] = React.useState(false);
  const [failed3d, setFailed3d] = React.useState(false);

  const handleReady = React.useCallback(() => {
    setReady3d(true);
  }, []);

  const handleUnavailable = React.useCallback(() => {
    setFailed3d(true);
    setReady3d(false);
  }, []);

  const showLive3d = stageMode === "3d" && !failed3d;
  const showFallback = stageMode === "fallback" || failed3d;
  const active3d = showLive3d && ready3d;

  return (
    <div
      className={cn(
        "relative mx-auto flex w-full max-w-[520px] flex-col items-center",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="hero-glow pointer-events-none absolute inset-[-18px] rounded-full bg-accent/55 blur-[64px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-2 top-6 size-64 rounded-full bg-warm-cta/10 blur-[64px]"
      />

      <div className="relative flex h-[470px] w-full items-center justify-center sm:h-[580px]">
        {showFallback ? (
          <div className="hero-enter relative flex justify-center">
            <div className="hero-float relative">
              <div className="relative w-[228px] rounded-[32px] bg-device-shell p-[5px] drop-shadow-[0_24px_40px_var(--device-shadow)] ring-1 ring-primary-foreground/15 sm:w-[274px] sm:rounded-[36px]">
                <div
                  aria-hidden="true"
                  className="absolute -left-[3px] top-[82px] h-6 w-[3px] rounded-l-sm bg-device-button"
                />
                <div
                  aria-hidden="true"
                  className="absolute -left-[3px] top-[122px] h-10 w-[3px] rounded-l-sm bg-device-button"
                />
                <div
                  aria-hidden="true"
                  className="absolute -right-[3px] top-[110px] h-12 w-[3px] rounded-r-sm bg-device-button"
                />

                <div className="relative overflow-hidden rounded-[27px] bg-device-shell sm:rounded-[31px]">
                  <Image
                    src="/illustrations/app-screen.png?v=3"
                    alt="Tampilan aplikasi Pulih di ponsel: Nyala, Jeda, dan ringkasan pemulihan."
                    width={300}
                    height={640}
                    priority
                    className="block h-auto w-full"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute left-1/2 top-[9px] flex h-4 w-16 -translate-x-1/2 items-center justify-center rounded-full bg-device-shell sm:h-5 sm:w-20"
                  >
                    <span className="h-1 w-7 rounded-full bg-primary-foreground/20 sm:w-8" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {!showFallback && !active3d ? (
          <div
            aria-hidden="true"
            className="h-[420px] w-[210px] animate-pulse rounded-[32px] border border-primary/10 bg-primary/5 motion-reduce:animate-none sm:h-[500px] sm:w-[248px] sm:rounded-[36px]"
          />
        ) : null}

        {showLive3d ? (
          <div
            className={cn(
              "absolute inset-0 transition-opacity duration-300",
              active3d ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            <HeroPhone3D
              onReady={handleReady}
              onUnavailable={handleUnavailable}
            />
          </div>
        ) : null}
      </div>

      {active3d ? (
        <p className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/80 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur-xs">
          <MoveHorizontal className="size-3.5 text-primary" aria-hidden="true" />
          <span>Geser untuk memutar tampilan 3D</span>
        </p>
      ) : null}
    </div>
  );
}
