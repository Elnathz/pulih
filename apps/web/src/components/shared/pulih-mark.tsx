import { cn } from "@/lib/utils";

interface PulihMarkProps {
  className?: string;
  /**
   * solid: sage-green tile with light bars (default, on cream surfaces).
   * inverse: light tile with green bars (on the dark green footer).
   */
  variant?: "solid" | "inverse";
}

/**
 * Pulih symbol, concept 2 "Jeda & Napas" (Figma 385:282). Two pause bars over
 * a calm breath line. Drawn inline with semantic tokens so it inherits the
 * surrounding theme instead of shipping a second raster/serialized asset.
 */
export function PulihMark({ className, variant = "solid" }: PulihMarkProps) {
  const tile = variant === "solid" ? "var(--primary)" : "var(--primary-foreground)";
  const bars = variant === "solid" ? "var(--primary-foreground)" : "var(--primary)";

  return (
    <svg
      viewBox="0 0 40 40"
      role="img"
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0", className)}
    >
      <rect width="40" height="40" rx="11" fill={tile} />
      <rect x="13" y="13" width="5" height="14" rx="2.5" fill={bars} />
      <rect x="22" y="13" width="5" height="14" rx="2.5" fill={bars} fillOpacity="0.65" />
      <path
        d="M11 30.5C15.5 33 24.5 33 29 30.5"
        fill="none"
        stroke={bars}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
    </svg>
  );
}
