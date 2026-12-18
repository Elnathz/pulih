"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LEVELS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export interface UrgeLevelPickerProps {
  idPrefix: string;
  legend: string;
  hint: string;
  value: number | null;
  onChange: (nextValue: number | null) => void;
  highThreshold?: number;
}

/**
 * Shared optional 0–10 urge intensity control used by Jeda and Nyala.
 * Keeps skipping explicit so users never feel forced to score themselves.
 */
export function UrgeLevelPicker({
  idPrefix,
  legend,
  hint,
  value,
  onChange,
  highThreshold = 8,
}: UrgeLevelPickerProps) {
  const hintId = `${idPrefix}-hint`;
  const legendId = `${idPrefix}-legend`;

  return (
    <fieldset
      aria-labelledby={legendId}
      aria-describedby={hintId}
      className="flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <legend
            id={legendId}
            className="text-sm font-semibold text-foreground"
          >
            {legend}
          </legend>
          {value !== null ? (
            <span
              className={cn(
                "tabular-nums-idr rounded-full px-2 py-0.5 text-[11px] font-semibold",
                value >= highThreshold
                  ? "bg-warm-cta/12 text-warm-cta"
                  : "bg-secondary text-primary",
              )}
            >
              {value}/10
            </span>
          ) : null}
        </div>
        <Button
          type="button"
          variant={value === null ? "secondary" : "ghost"}
          size="sm"
          className="min-h-9 rounded-full px-3 text-xs"
          aria-pressed={value === null}
          onClick={() => onChange(null)}
        >
          Lewati intensitas
        </Button>
      </div>

      <p id={hintId} className="text-xs text-muted-foreground">
        {hint}
      </p>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1 rounded-xl bg-background p-1.5 ring-1 ring-border/65">
        {LEVELS.map((level) => {
          const selected = value === level;
          const isHigh = level >= highThreshold;
          return (
            <button
              key={level}
              type="button"
              className={cn(
                "tabular-nums-idr flex min-h-11 min-w-11 items-center justify-center rounded-lg text-sm font-semibold transition-[background-color,color,transform,box-shadow] duration-150 active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                selected
                  ? isHigh
                    ? "bg-warm-cta text-warm-cta-foreground shadow-[0_6px_14px_-6px_rgba(142,74,31,0.55)]"
                    : "bg-primary text-primary-foreground shadow-[0_6px_14px_-6px_rgba(24,71,53,0.45)]"
                  : isHigh
                    ? "text-warm-cta/90 hover:bg-warm-cta/12 hover:text-warm-cta"
                    : "text-foreground/80 hover:bg-card hover:text-foreground hover:shadow-[0_1px_2px_rgba(24,71,53,0.08)]",
              )}
              aria-pressed={selected}
              aria-label={`Intensitas ${level} dari 10${isHigh ? " (dorongan berat)" : ""}`}
              onClick={() => onChange(selected ? null : level)}
            >
              {level}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>0 = sangat ringan</span>
        <span className="font-medium text-warm-cta/85">
          {highThreshold}–10 = dorongan berat
        </span>
      </div>
    </fieldset>
  );
}
