import type * as React from "react";
import { cn } from "@/lib/utils";

interface VantaFogCanvasProps {
  /** Intensity of the subtle mist currents over the primary Forest Green surface. */
  intensity?: number;
  className?: string;
}

/**
 * Pure-CSS multi-layer organic mist backdrop driven by Pulih semantic tokens.
 * GPU-composited drifting plumes with zero WebGL contexts or JS RAF overhead.
 */
export function VantaFogCanvas({
  intensity = 0.85,
  className,
}: VantaFogCanvasProps) {
  const clamped = Math.max(0.25, Math.min(1, intensity));
  const emeraldOpacity = Number((0.72 * clamped).toFixed(2));
  const sageOpacity = Number((0.46 * clamped).toFixed(2));
  const warmOpacity = Number((0.36 * clamped).toFixed(2));

  const baseStyle: React.CSSProperties = {
    background:
      "linear-gradient(140deg, color-mix(in srgb, var(--primary) 30%, #030d09) 0%, color-mix(in srgb, var(--primary) 58%, #061b12) 48%, color-mix(in srgb, var(--primary) 32%, #030c08) 100%)",
  };

  return (
    <div
      aria-hidden="true"
      style={baseStyle}
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        className,
      )}
    >
      <div
        className="fog-plume-a absolute -bottom-1/3 -left-1/4 h-[135%] w-[82%] rounded-full blur-3xl"
        style={{
          opacity: emeraldOpacity,
          background:
            "radial-gradient(closest-side, color-mix(in srgb, var(--primary) 88%, #2f8f63) 0%, color-mix(in srgb, var(--primary) 42%, transparent) 56%, transparent 100%)",
        }}
      />
      <div
        className="fog-plume-b absolute -right-1/6 -top-1/3 h-[125%] w-[74%] rounded-full blur-3xl"
        style={{
          opacity: sageOpacity,
          background:
            "radial-gradient(closest-side, color-mix(in srgb, var(--secondary) 52%, var(--primary)) 0%, color-mix(in srgb, var(--primary) 34%, transparent) 58%, transparent 100%)",
        }}
      />
      <div
        className="fog-plume-c absolute -bottom-1/4 right-[8%] h-[95%] w-[58%] rounded-full blur-3xl"
        style={{
          opacity: warmOpacity,
          background:
            "radial-gradient(closest-side, color-mix(in srgb, var(--warm-cta) 68%, transparent) 0%, color-mix(in srgb, var(--warm-cta) 22%, transparent) 52%, transparent 100%)",
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(115% 110% at 50% 50%, transparent 48%, rgba(2, 10, 7, 0.42) 100%)",
        }}
      />
    </div>
  );
}
