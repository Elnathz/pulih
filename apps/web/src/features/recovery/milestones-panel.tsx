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

  return (
    <Card>
      <CardHeader className="gap-1.5">
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <Award className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>Pencapaian kumulatif</span>
        </div>
        <CardTitle className="text-lg">Milestone Nyala</CardTitle>
        <CardDescription>
          Dihitung dari total hari check-in ({totalCheckins} hari). Bersifat
          permanen dan tidak dicabut saat kekambuhan.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {milestones.length > 0 ? (
          <ul className="flex flex-col gap-2.5">
            {milestones.map((item) => (
              <li
                key={item.code}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-secondary/50 px-3.5 py-2.5"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium text-foreground">
                    {item.label}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Ambang {item.threshold} hari check-in · terbuka{" "}
                    {formatDateId(item.unlockedAt)}
                  </span>
                </div>
                <Badge variant="secondary">Tercapai · permanen</Badge>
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
          <div className="border-t border-border pt-3">
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Target check-in berikutnya
            </p>
            <div className="flex flex-wrap gap-2">
              {upcomingThresholds.map((threshold) => {
                const remaining = Math.max(0, threshold - totalCheckins);
                return (
                  <Badge key={threshold} variant="outline" className="tabular-nums-idr">
                    {threshold} hari ({remaining} lagi)
                  </Badge>
                );
              })}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
