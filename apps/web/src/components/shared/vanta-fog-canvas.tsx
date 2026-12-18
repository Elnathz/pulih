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

  const style: React.CSSProperties = {
    opacity: clamped,
    background: [
      "radial-gradient(62% 72% at 16% 18%, color-mix(in srgb, var(--accent) 26%, transparent) 0%, transparent 66%)",
      "radial-gradient(54% 64% at 86% 24%, color-mix(in srgb, var(--warm-cta) 24%, transparent) 0%, transparent 68%)",
      "radial-gradient(70% 80% at 54% 96%, color-mix(in srgb, var(--accent) 18%, transparent) 0%, transparent 64%)",
      "linear-gradient(135deg, var(--primary) 0%, color-mix(in srgb, var(--primary) 86%, var(--accent)) 54%, var(--primary) 100%)",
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
