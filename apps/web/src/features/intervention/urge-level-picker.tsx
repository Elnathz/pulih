"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DEFAULT_HIGH_DISTRESS_THRESHOLD } from "./constants";

const LEVELS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

interface UrgeLevelPickerProps {
  idPrefix: string;
  legend: string;
  hint: string;
  value: number | null;
  onChange: (nextValue: number | null) => void;
  highThreshold?: number;
}

/**
 * Shared optional 0–10 urge intensity control for Jeda step 1 and evaluation.
 * Keeps skipping explicit so users never feel forced to score themselves.
 */
export function UrgeLevelPicker({
  idPrefix,
  legend,
  hint,
  value,
  onChange,
  highThreshold = DEFAULT_HIGH_DISTRESS_THRESHOLD,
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
        <legend
          id={legendId}
          className="text-sm font-medium text-foreground"
        >
          {legend}
        </legend>
        <Button
          type="button"
          variant={value === null ? "secondary" : "ghost"}
          size="sm"
          className="min-h-11"
          aria-pressed={value === null}
          onClick={() => onChange(null)}
        >
          Lewati intensitas
        </Button>
      </div>

      <p id={hintId} className="text-xs text-muted-foreground">
        {hint}
      </p>

      <div className="flex flex-wrap gap-2">
        {LEVELS.map((level) => {
          const selected = value === level;
          const isHigh = level >= highThreshold;
          return (
            <Button
              key={level}
              type="button"
              variant={selected ? (isHigh ? "destructive" : "default") : "outline"}
              className={cn(
                "tabular-nums-idr min-h-11 min-w-11 px-3",
                isHigh && !selected && "border-destructive/50",
              )}
              aria-pressed={selected}
              aria-label={`Intensitas ${level} dari 10${isHigh ? " (dorongan berat)" : ""}`}
              onClick={() => onChange(selected ? null : level)}
            >
              {level}
            </Button>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>0 = sangat ringan</span>
        <span>{highThreshold}–10 = dorongan berat</span>
      </div>
    </fieldset>
  );
}
