const PHASE_MS = 5_000;
export const BREATHING_DURATION_SECONDS = 60;

export function getBreathingFrame(elapsedMs: number) {
  const phaseMs = elapsedMs % (PHASE_MS * 2);
  const inhaling = phaseMs < PHASE_MS;
  const progress = (1 - Math.cos(Math.PI * phaseMs / PHASE_MS)) / 2;

  return {
    phase: inhaling ? "inhale" : "exhale",
    scale: 0.82 + progress * 0.28,
  };
}
