"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BreathPhase, BreathTick } from "./jeda-breathing-orb-3d";

const JedaBreathingOrb3D = dynamic(() => import("./jeda-breathing-orb-3d"), {
  ssr: false,
});

const BREATH_STEPS: ReadonlyArray<{
  phase: BreathPhase;
  label: string;
  durationSec: number;
  cue: string;
}> = [
  {
    phase: 0,
    label: "Tarik pelan",
    durationSec: 4,
    cue: "Tarik napas perlahan melalui hidung.",
  },
  {
    phase: 1,
    label: "Tahan sebentar",
    durationSec: 2,
    cue: "Tahan sejenak tanpa memaksa.",
  },
  {
    phase: 2,
    label: "Hembuskan",
    durationSec: 4,
    cue: "Hembuskan perlahan, lepaskan ketegangan.",
  },
];

function subscribeReducedMotion(onChange: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

function getCanRender3DClient(): boolean {
  if (typeof window === "undefined") return false;
  if (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return false;
  }
  return typeof window.WebGLRenderingContext !== "undefined";
}

function getCanRender3DServer(): boolean {
  return false;
}

const INITIAL_TICK: BreathTick = {
  phase: 0,
  session: 1,
  second: 1,
  durationSec: 4,
};

/**
 * Interactive Jeda breathing stage for `/fitur` featuring a silky-smooth
 * Three.js breathing orb synced with live session cycling (`Sesi 1..3 dari 3`)
 * and a gentle second cue per breath phase.
 */
export function JedaBreathingStage() {
  const canRender3D = React.useSyncExternalStore(
    subscribeReducedMotion,
    getCanRender3DClient,
    getCanRender3DServer,
  );
  const [tick, setTick] = React.useState<BreathTick>(INITIAL_TICK);
  const [ready3d, setReady3d] = React.useState(false);
  const [failed3d, setFailed3d] = React.useState(false);
  const [paused, setPaused] = React.useState(false);

  const handleTick = React.useCallback((next: BreathTick) => {
    setTick(next);
  }, []);

  const handleReady = React.useCallback(() => {
    setReady3d(true);
  }, []);

  const handleUnavailable = React.useCallback(() => {
    setFailed3d(true);
    setReady3d(false);
  }, []);

  const showLive3d = canRender3D && !failed3d;
  const active3d = showLive3d && ready3d;
  const activeStep = BREATH_STEPS[tick.phase];
  const progressRatio = active3d
    ? Math.max(0.1, Math.min(1, tick.second / tick.durationSec))
    : 0.35;

  return (
    <div className="flex flex-col gap-5 rounded-xl border border-primary-foreground/20 bg-primary-foreground/5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-primary-foreground/80">
        <span>Panduan ritme napas</span>
        <div className="flex items-center gap-2">
          <span className="tabular-nums-idr inline-flex items-center gap-2 rounded-full bg-primary-foreground/12 px-2.5 py-1 font-medium text-primary-foreground">
            <span>Sesi {active3d ? tick.session : 1} dari 3</span>
            {active3d ? (
              <span className="text-primary-foreground/75">
                {tick.second}/{tick.durationSec} dtk
              </span>
            ) : null}
          </span>
          <button
            type="button"
            aria-pressed={paused}
            aria-label={paused ? "Lanjutkan animasi napas" : "Jeda animasi napas"}
            onClick={() => setPaused((prev) => !prev)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-primary-foreground/25 bg-primary-foreground/10 px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary-foreground/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-8"
          >
            {paused ? (
              <Play className="size-3" aria-hidden="true" />
            ) : (
              <Pause className="size-3" aria-hidden="true" />
            )}
            <span>{paused ? "Lanjutkan" : "Jeda"}</span>
          </button>
        </div>
      </div>

      <div className="relative flex h-44 w-full items-center justify-center sm:h-52">
        {!active3d ? (
          <div className="relative flex items-center justify-center">
            <span
              aria-hidden="true"
              className={cn(
                "absolute size-24 rounded-full border border-primary-foreground/35",
                !paused && "breath-ring",
              )}
            />
            <span
              aria-hidden="true"
              className="flex size-14 items-center justify-center rounded-full bg-primary-foreground/12"
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="size-5 fill-primary-foreground/85"
              >
                <rect x="7" y="5" width="3.5" height="14" rx="1.5" />
                <rect x="13.5" y="5" width="3.5" height="14" rx="1.5" />
              </svg>
            </span>
          </div>
        ) : null}

        {showLive3d ? (
          <div
            className={cn(
              "absolute inset-0 transition-opacity duration-500",
              active3d ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            <JedaBreathingOrb3D
              paused={paused}
              onTick={handleTick}
              onReady={handleReady}
              onUnavailable={handleUnavailable}
            />
          </div>
        ) : null}
      </div>

      <div className="flex flex-col items-center gap-1.5 text-center">
        <p className="text-base font-medium">
          {active3d ? activeStep.cue : "Tarik napas, lalu hembuskan perlahan."}
        </p>
        <p className="max-w-xs text-sm text-primary-foreground/75">
          Ikuti ritme yang nyaman. Tidak ada skor atau batas wajib.
        </p>
      </div>

      <div className="flex flex-col gap-3 border-t border-primary-foreground/15 pt-4">
        <div
          aria-hidden="true"
          className="h-1 w-full overflow-hidden rounded-full bg-primary-foreground/15"
        >
          <div
            className="h-full w-full origin-left rounded-full bg-primary-foreground/85 transition-transform duration-700 ease-out"
            style={{ transform: `scaleX(${progressRatio})` }}
          />
        </div>

        <ol className="grid grid-cols-3 gap-2 text-center text-xs">
          {BREATH_STEPS.map((step) => {
            const isCurrent = active3d && step.phase === tick.phase;
            return (
              <li
                key={step.label}
                className={cn(
                  "rounded-lg py-2 font-medium transition-[background-color,color] duration-300",
                  isCurrent
                    ? "bg-primary-foreground text-primary"
                    : "bg-primary-foreground/10 text-primary-foreground/85",
                )}
              >
                {step.label}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
