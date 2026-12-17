"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { ArrowRight, Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BREATHING_DURATION_SECONDS, getBreathingFrame } from "./jeda-breathing-rhythm";
import "./jeda-breathing-stage.css";

const BreathingOrb = dynamic(
  () => import("./jeda-breathing-orb-3d").catch(() => ({ default: () => null })),
  { ssr: false },
);

const motionPreference = "(prefers-reduced-motion: reduce)";

function subscribeToMotionPreference(onChange: () => void) {
  const preference = window.matchMedia?.(motionPreference);
  preference?.addEventListener("change", onChange);
  return () => preference?.removeEventListener("change", onChange);
}

function canRenderOrb() {
  return Boolean(window.WebGL2RenderingContext && !window.matchMedia?.(motionPreference).matches);
}

interface JedaBreathingStageProps {
  headingRef: React.Ref<HTMLHeadingElement>;
  onContinue: () => void;
}

export function JedaBreathingStage({ headingRef, onContinue }: JedaBreathingStageProps) {
  const [playback, setPlayback] = React.useState<"idle" | "playing" | "paused" | "complete">("idle");
  const [elapsedSeconds, setElapsedSeconds] = React.useState(0);
  const [orbReady, setOrbReady] = React.useState(false);
  const [orbUnavailable, setOrbUnavailable] = React.useState(false);
  const canRender3D = React.useSyncExternalStore(subscribeToMotionPreference, canRenderOrb, () => false);
  const clock = React.useRef<{ elapsedMs: number; startedAt: number | null }>({
    elapsedMs: 0,
    startedAt: null,
  });
  const getElapsedMs = React.useCallback(() => {
    const { elapsedMs, startedAt } = clock.current;
    const currentMs = startedAt === null ? elapsedMs : elapsedMs + (performance.now() - startedAt);
    return Math.min(BREATHING_DURATION_SECONDS * 1_000, currentMs);
  }, []);

  const syncTime = React.useCallback((elapsedMs: number) => {
    const seconds = Math.floor(elapsedMs / 1_000);
    setElapsedSeconds(seconds);
    if (seconds === BREATHING_DURATION_SECONDS) {
      clock.current = { elapsedMs, startedAt: null };
      setPlayback("complete");
    }
  }, []);

  React.useEffect(() => {
    if (playback !== "playing") return;
    const interval = window.setInterval(() => syncTime(getElapsedMs()), 125);
    return () => window.clearInterval(interval);
  }, [getElapsedMs, playback, syncTime]);

  function togglePlayback() {
    if (playback === "playing") {
      clock.current = { elapsedMs: getElapsedMs(), startedAt: null };
      setPlayback("paused");
      syncTime(clock.current.elapsedMs);
    } else {
      if (playback === "complete") {
        clock.current.elapsedMs = 0;
        setElapsedSeconds(0);
      }
      clock.current.startedAt = performance.now();
      setPlayback("playing");
    }
  }

  const { phase } = getBreathingFrame(elapsedSeconds * 1_000);
  const tone = playback === "playing" ? phase : playback;
  const secondsLeft = BREATHING_DURATION_SECONDS - elapsedSeconds;
  const timer = `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(secondsLeft % 60).padStart(2, "0")}`;
  const showOrb = canRender3D && (playback === "playing" || playback === "paused") && !orbUnavailable;
  const onOrbReady = React.useCallback(() => setOrbReady(true), []);
  const onOrbUnavailable = React.useCallback(() => setOrbUnavailable(true), []);
  const controlLabel = {
    idle: "Mulai latihan",
    playing: "Jeda latihan",
    paused: "Lanjutkan latihan",
    complete: "Ulangi latihan",
  }[playback];
  const instruction = {
    idle: "Bernapas pelan",
    playing: phase === "inhale" ? "Tarik napas" : "Hembuskan napas",
    paused: "Latihan dijeda",
    complete: "Latihan selesai",
  }[playback];
  const ControlIcon = { idle: Play, playing: Pause, paused: Play, complete: RotateCcw }[playback];

  return (
    <section aria-labelledby="napas-jeda" className="grid gap-4">
      <div className="space-y-2">
        <h2
          ref={headingRef}
          id="napas-jeda"
          tabIndex={-1}
          className="w-fit rounded-sm text-2xl font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:text-3xl"
        >
          Atur napas dulu
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          Ikuti ritme yang terasa nyaman. Kamu bisa langsung lanjut saat siap.
        </p>
      </div>

      <div data-tone={tone} className="jeda-breathing-panel overflow-hidden rounded-2xl">
        <div className="relative isolate grid min-h-60 place-items-center overflow-hidden sm:min-h-72">
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 grid place-items-center motion-safe:transition-opacity",
              (playback === "paused" || playback === "complete" || (showOrb && orbReady)) && "opacity-0",
            )}
          >
            <div className="grid size-56 place-items-center rounded-full bg-current/8 sm:size-72">
              <div className="grid size-40 place-items-center rounded-full bg-current/8 sm:size-52">
                <div className="size-24 rounded-full bg-current/10 sm:size-32" />
              </div>
            </div>
          </div>
          {showOrb ? (
            <div
              aria-hidden="true"
              data-visible={orbReady && playback === "playing"}
              className="jeda-breathing-orb pointer-events-none absolute inset-0"
            >
              <BreathingOrb
                playing={playback === "playing"}
                getElapsedMs={getElapsedMs}
                onReady={onOrbReady}
                onUnavailable={onOrbUnavailable}
              />
            </div>
          ) : null}
          <p role="status" className="relative px-4 text-center text-3xl font-semibold tracking-tight sm:text-4xl">
            {instruction}
          </p>
        </div>
        <div className="flex flex-col items-center gap-3 px-4 pb-6 sm:gap-4 sm:pb-8">
          <span
            role="timer"
            aria-label="Sisa waktu latihan"
            aria-live="off"
            className="text-2xl leading-none font-medium tracking-tight tabular-nums"
          >
            {timer}
          </span>
          <button
            type="button"
            className="group flex min-h-11 cursor-pointer flex-col items-center gap-2 rounded-lg px-3 py-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
            onClick={togglePlayback}
          >
            <span className="grid size-14 place-items-center rounded-full bg-background text-foreground motion-safe:transition-transform motion-safe:group-active:scale-95">
              <ControlIcon size={23} aria-hidden="true" />
            </span>
            {controlLabel}
          </button>
        </div>
      </div>

      <Button
        type="button"
        variant="outline"
        onClick={onContinue}
        className="min-h-11 justify-self-end px-5 text-primary"
      >
        {playback === "idle" ? "Lewati ke pemicu" : "Lanjut ke pemicu"}
        <ArrowRight aria-hidden="true" />
      </Button>
    </section>
  );
}
