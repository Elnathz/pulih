import type * as React from "react";
import { Award, Check, Flame, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDateId } from "@/lib/format";
import { cn } from "@/lib/utils";
import { MILESTONE_THRESHOLDS, type EarnedMilestone } from "./constants";

interface MilestonesPanelProps {
  milestones: EarnedMilestone[];
  totalCheckins: number;
}

const STAGE_CAPTION: Record<(typeof MILESTONE_THRESHOLDS)[number], string> = {
  1: "Langkah awal",
  7: "Satu pekan rutin",
  14: "Dua pekan konsisten",
  30: "Satu bulan penuh",
  60: "Dua bulan bertumbuh",
  90: "Tiga bulan terjaga",
};

/**
 * Full-width milestone journey stepper rendered directly from backend
 * `EarnedMilestoneDto[]` (`PR #18`) plus remaining cumulative check-in thresholds
 * (`PRD FR-03.3`). Keeps the progress rail cleanly above the stage cards so lines
 * never intersect labels.
 */
export function MilestonesPanel({
  milestones,
  totalCheckins,
}: MilestonesPanelProps) {
  const earnedByThreshold = new Map(
    milestones.map((item) => [item.threshold, item]),
  );
  const upcomingThresholds = MILESTONE_THRESHOLDS.filter(
    (threshold) => !earnedByThreshold.has(threshold),
  );
  const nextThreshold = upcomingThresholds[0] ?? null;
  const nextProgress =
    nextThreshold !== null && nextThreshold > 0
      ? Math.min(1, Math.max(0.06, totalCheckins / nextThreshold))
      : 1;

  const unlockedCount = milestones.length;
  const completedSegments = Math.max(0, unlockedCount - 1);
  const partialNextSegment =
    unlockedCount > 0 && nextThreshold !== null
      ? Math.min(0.85, nextProgress * 0.7)
      : 0;
  const railFillRatio =
    MILESTONE_THRESHOLDS.length > 1
      ? Math.min(
          1,
          Math.max(
            0,
            (completedSegments + partialNextSegment) /
              (MILESTONE_THRESHOLDS.length - 1),
          ),
        )
      : 0;

  return (
    <Card
      style={{ "--dash-delay": "160ms" } as React.CSSProperties}
      className="dash-card-enter rounded-2xl border-border/65 bg-card shadow-[0_14px_32px_-12px_rgba(24,71,53,0.16),0_4px_12px_-3px_rgba(24,71,53,0.07)] transition-[border-color,box-shadow] duration-200 hover:border-primary/30"
    >
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
              <Award className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="font-display text-lg font-bold tracking-tight sm:text-xl">
                  Milestone Nyala
                </CardTitle>
                <span className="tabular-nums-idr rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                  {unlockedCount}/{MILESTONE_THRESHOLDS.length} tercapai
                </span>
              </div>
              <CardDescription>
                Dihitung dari total {totalCheckins} hari check-in. Pencapaian
                permanen dan tidak dicabut saat kambuh.
              </CardDescription>
            </div>
          </div>

          {nextThreshold !== null ? (
            <div className="flex min-w-[230px] flex-col gap-1.5 rounded-xl bg-background/85 px-4 py-3 ring-1 ring-border/65">
              <div className="flex items-baseline justify-between gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                  <Flame className="h-3.5 w-3.5 text-warm-cta" aria-hidden="true" />
                  <span>Target {nextThreshold} hari</span>
                </span>
                <span className="tabular-nums-idr font-bold text-primary">
                  {Math.min(totalCheckins, nextThreshold)}/{nextThreshold}
                </span>
              </div>
              <div
                aria-hidden="true"
                className="h-2 w-full overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="bar-grow h-full w-full origin-left rounded-full bg-primary"
                  style={{ transform: `scaleX(${nextProgress})` }}
                />
              </div>
            </div>
          ) : (
            <Badge
              variant="secondary"
              className="w-fit rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold text-primary"
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Semua tahap 90 hari tercapai
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {milestones.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Belum ada milestone yang terbuka. Catat check-in pertamamu untuk
            membuka pencapaian awal.
          </p>
        ) : null}

        {/* Dedicated desktop timeline rail cleanly separated above the stage cards */}
        <div
          aria-hidden="true"
          className="relative hidden grid-cols-6 items-center px-2 pt-1 lg:grid"
        >
          <div className="pointer-events-none absolute left-[8.333%] right-[8.333%] top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-border/80">
            {unlockedCount > 0 ? (
              <div
                className="bar-grow h-full origin-left rounded-full bg-primary"
                style={{ transform: `scaleX(${railFillRatio})` }}
              />
            ) : null}
          </div>

          {MILESTONE_THRESHOLDS.map((threshold) => {
            const earned = earnedByThreshold.has(threshold);
            const isNext = !earned && threshold === nextThreshold;
            return (
              <div key={threshold} className="relative z-10 flex justify-center">
                <span
                  className={cn(
                    "flex size-9 items-center justify-center rounded-full text-xs font-bold transition-transform duration-200",
                    earned
                      ? "bg-primary text-primary-foreground shadow-[0_8px_18px_-6px_rgba(24,71,53,0.55)] ring-4 ring-card"
                      : isNext
                        ? "border-2 border-warm-cta bg-card text-warm-cta shadow-[0_6px_16px_-6px_rgba(142,74,31,0.35)] ring-4 ring-card"
                        : "border border-border bg-background text-muted-foreground ring-4 ring-card",
                  )}
                >
                  {earned ? (
                    <Check className="h-4 w-4 stroke-[3]" />
                  ) : (
                    <span className="tabular-nums-idr">{threshold}</span>
                  )}
                </span>
              </div>
            );
          })}
        </div>

        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {MILESTONE_THRESHOLDS.map((threshold) => {
            const earned = earnedByThreshold.get(threshold);
            const isNext = !earned && threshold === nextThreshold;
            const remaining = Math.max(0, threshold - totalCheckins);
            const stepProgress =
              threshold > 0
                ? Math.min(1, Math.max(0.08, totalCheckins / threshold))
                : 0;

            return (
              <li
                key={threshold}
                className={cn(
                  "flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition-[transform,border-color,box-shadow] duration-150",
                  earned
                    ? "border-primary/35 border-t-2 border-t-primary bg-secondary/45 shadow-[0_10px_20px_-14px_rgba(24,71,53,0.35)] hover:-translate-y-0.5 hover:border-primary/55"
                    : isNext
                      ? "border-warm-cta/45 border-t-2 border-t-warm-cta bg-card shadow-[0_12px_24px_-14px_rgba(142,74,31,0.28)]"
                      : "border-border/60 bg-background/70",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold lg:hidden",
                      earned
                        ? "bg-primary text-primary-foreground"
                        : isNext
                          ? "border border-warm-cta bg-warm-cta/10 text-warm-cta"
                          : "border border-border bg-card text-muted-foreground",
                    )}
                  >
                    {earned ? (
                      <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                    ) : (
                      <span className="tabular-nums-idr">{threshold}</span>
                    )}
                  </span>

                  <span
                    className={cn(
                      "text-[11px] font-semibold",
                      earned
                        ? "text-primary"
                        : isNext
                          ? "text-warm-cta"
                          : "text-muted-foreground",
                    )}
                  >
                    {STAGE_CAPTION[threshold]}
                  </span>
                </div>

                <div className="flex min-w-0 flex-col gap-1">
                  <p
                    className={cn(
                      "font-display text-sm font-bold leading-snug tracking-tight",
                      earned || isNext
                        ? "text-foreground"
                        : "text-muted-foreground",
                    )}
                  >
                    {earned ? earned.label : `${threshold} hari check-in`}
                  </p>

                  {earned ? (
                    <p className="text-[11px] text-muted-foreground">
                      Terbuka {formatDateId(earned.unlockedAt)}
                    </p>
                  ) : isNext ? (
                    <div className="mt-0.5 flex flex-col gap-1.5">
                      <div
                        aria-hidden="true"
                        className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                      >
                        <div
                          className="h-full rounded-full bg-warm-cta"
                          style={{ width: `${Math.round(stepProgress * 100)}%` }}
                        />
                      </div>
                      <span className="tabular-nums-idr text-[11px] font-semibold text-warm-cta">
                        {remaining} hari lagi
                      </span>
                    </div>
                  ) : (
                    <p className="tabular-nums-idr text-[11px] text-muted-foreground">
                      {remaining} hari lagi
                    </p>
                  )}
                </div>

                {earned ? (
                  <span className="w-fit rounded-full bg-card px-2.5 py-0.5 text-[10px] font-semibold text-primary ring-1 ring-primary/20">
                    Tercapai · permanen
                  </span>
                ) : isNext ? (
                  <span className="w-fit rounded-full bg-warm-cta/10 px-2.5 py-0.5 text-[10px] font-semibold text-warm-cta">
                    Target aktif
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}
