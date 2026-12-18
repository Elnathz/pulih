"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { MoveHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

const HeroPhone3D = dynamic(() => import("./hero-phone-3d"), {
  ssr: false,
});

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

// Defers the static 2D phone fallback until WebGL fails or reduced-motion is enabled.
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
        "relative mx-auto flex w-full max-w-[520px] flex-col items-center gap-2",
        className,
      )}
    >
      <div className="relative flex h-[230px] w-full items-center justify-center sm:h-[420px] lg:h-[580px]">
        {showFallback ? (
          <div className="hero-enter relative flex justify-center">
            <div className="relative">
              <div className="relative w-[108px] rounded-[20px] bg-device-shell p-[4px] drop-shadow-[0_18px_28px_var(--device-shadow)] ring-1 ring-primary-foreground/15 sm:w-[220px] sm:rounded-[32px] sm:p-[5px] lg:w-[274px] lg:rounded-[36px]">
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
                    src="/illustrations/app-screen.png?v=6"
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
            className="h-[206px] w-[104px] rounded-[20px] border border-border/60 bg-muted/60 sm:h-[400px] sm:w-[205px] sm:rounded-[32px] lg:h-[500px] lg:w-[248px] lg:rounded-[36px]"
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
        <p className="hidden items-center gap-1.5 text-xs font-medium text-muted-foreground sm:inline-flex">
          <MoveHorizontal className="size-3.5 text-primary" aria-hidden="true" />
          <span>Geser untuk memutar tampilan 3D</span>
        </p>
      ) : null}
    </div>
  );
}
