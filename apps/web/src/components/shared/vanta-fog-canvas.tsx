import type * as React from "react";
import { cn } from "@/lib/utils";

interface VantaFogCanvasProps {
  /** Intensity of the subtle mist currents over the primary Forest Green surface. */
  intensity?: number;
  className?: string;
}

/**
 * Pure-CSS atmospheric mist backdrop driven by Pulih semantic tokens.
 * Replaces the continuous Three.js fBm WebGL shader to eliminate extra GPU
 * contexts, pointermove layout reflows, and Three.js bundle weight on /fitur and /bantuan.
 */
export function VantaFogCanvas({
  intensity = 0.85,
  className,
}: VantaFogCanvasProps) {
  const clamped = Math.max(0.25, Math.min(1, intensity));
  const mistPrimary = Math.round(62 * clamped);
  const mistMid = Math.round(44 * clamped);
  const mistAccent = Math.round(11 * clamped);

  const style: React.CSSProperties = {
    background: [
      `radial-gradient(56% 64% at 14% 72%, color-mix(in srgb, var(--primary) ${mistPrimary}%, transparent) 0%, transparent 68%)`,
      `radial-gradient(52% 60% at 74% 38%, color-mix(in srgb, var(--primary) ${mistMid}%, transparent) 0%, transparent 66%)`,
      `radial-gradient(46% 54% at 88% 84%, color-mix(in srgb, var(--accent) ${mistAccent}%, transparent) 0%, transparent 64%)`,
      "linear-gradient(145deg, color-mix(in srgb, var(--primary) 34%, #020b07) 0%, color-mix(in srgb, var(--primary) 54%, #04140d) 50%, color-mix(in srgb, var(--primary) 36%, #020b07) 100%)",
    ].join(", "),
  };

  return (
    <div
      aria-hidden="true"
      style={style}
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        className,
      )}
    />
  );
}
