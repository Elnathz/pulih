import type * as React from "react";
import { Award } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDateId } from "@/lib/format";
import { MILESTONE_THRESHOLDS, type EarnedMilestone } from "./constants";

interface MilestonesPanelProps {
  milestones: EarnedMilestone[];
  totalCheckins: number;
}

/**
 * Renders structured milestones directly from backend `EarnedMilestoneDto[]`
 * (`PR #18`) plus remaining cumulative check-in thresholds (`PRD FR-03.3`).
 */
export function MilestonesPanel({
  milestones,
  totalCheckins,
}: MilestonesPanelProps) {
  const unlockedThresholds = new Set(milestones.map((item) => item.threshold));
  const upcomingThresholds = MILESTONE_THRESHOLDS.filter(
    (threshold) => !unlockedThresholds.has(threshold),
  );

  const nextThreshold = upcomingThresholds[0] ?? null;
  const nextProgress =
    nextThreshold !== null && nextThreshold > 0
      ? Math.min(1, Math.max(0.05, totalCheckins / nextThreshold))
      : 1;

  return (
    <Card
      style={{ "--dash-delay": "180ms" } as React.CSSProperties}
      className="dash-card-enter flex h-full flex-col justify-between rounded-2xl border-border/65 bg-card shadow-[0_14px_32px_-12px_rgba(24,71,53,0.16),0_4px_12px_-3px_rgba(24,71,53,0.07)] transition-[border-color,box-shadow] duration-200 hover:border-primary/30"
    >
      <CardHeader className="gap-1.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-primary">
          <span className="flex size-7 items-center justify-center rounded-lg bg-secondary text-primary">
            <Award className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>Pencapaian kumulatif</span>
        </div>
        <CardTitle className="text-lg">Milestone Nyala</CardTitle>
        <CardDescription>
          Dihitung dari total hari check-in ({totalCheckins} hari). Bersifat
          permanen dan tidak dicabut saat kekambuhan.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-4">
        {milestones.length > 0 ? (
          <ul className="flex flex-col gap-2.5">
            {milestones.map((item) => (
              <li
                key={item.code}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/75 bg-background/90 px-3.5 py-3 transition-[transform,border-color,box-shadow] duration-150 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-[0_10px_20px_-12px_rgba(24,71,53,0.22)]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-[0_6px_12px_-6px_rgba(24,71,53,0.45)]">
                    <Award className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-sm font-semibold text-foreground">
                      {item.label}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {item.threshold} hari · {formatDateId(item.unlockedAt)}
                    </span>
                  </div>
                </div>
                <Badge
                  variant="secondary"
                  className="shrink-0 whitespace-nowrap bg-secondary text-[11px] font-semibold text-primary"
                >
                  Tercapai · permanen
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            Belum ada milestone yang terbuka. Catat check-in pertamamu untuk
            membuka pencapaian awal.
          </p>
        )}

        {upcomingThresholds.length > 0 ? (
          <div className="flex flex-col gap-3 border-t border-border/70 pt-3.5">
            {nextThreshold !== null ? (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-foreground">
                    Menuju target {nextThreshold} hari
                  </span>
                  <span className="tabular-nums-idr font-semibold text-primary">
                    {Math.min(totalCheckins, nextThreshold)}/{nextThreshold} hari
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
            ) : null}
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">
                Target check-in berikutnya
              </p>
              <div className="flex flex-wrap gap-2">
                {upcomingThresholds.map((threshold) => {
                  const remaining = Math.max(0, threshold - totalCheckins);
                  return (
                    <Badge
                      key={threshold}
                      variant="outline"
                      className="tabular-nums-idr rounded-full bg-background/80 px-2.5 py-0.5"
                    >
                      {threshold} hari ({remaining} lagi)
                    </Badge>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
