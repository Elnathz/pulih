import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDateId } from "@/lib/format";
import { formatTriggerLabel } from "@/lib/recovery-labels";
import type { DashboardTriggerPattern } from "./constants";

interface TriggerPatternCardProps {
  pattern: DashboardTriggerPattern;
}

/**
 * Self-reported trigger distribution (`PRD FR-10.1`): enforces honest empty
 * state below `minRequired` (7) and pairs GPU-composited scaleX bars with
 * explicit text counts.
 */
export function TriggerPatternCard({ pattern }: TriggerPatternCardProps) {
  const maxCount = pattern.topTriggers.reduce(
    (highest, item) => Math.max(highest, item.count),
    0,
  );

  return (
    <Card>
      <CardHeader className="gap-1.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-primary">
          <BarChart3 className="h-4 w-4" aria-hidden="true" />
          <span>Pola pemicu ({pattern.windowDays} hari terakhir)</span>
        </div>
        <CardTitle className="text-lg">Pemicu dari check-in Nyala</CardTitle>
        <CardDescription className="text-xs leading-relaxed">
          {pattern.updatedAt
            ? `Berdasarkan ${pattern.sampleSize} hari berpemicu (terbaru ${formatDateId(pattern.updatedAt)}).`
            : `Memerlukan minimal ${pattern.minRequired} check-in berpemicu dalam ${pattern.windowDays} hari terakhir.`}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {!pattern.sufficientData || pattern.topTriggers.length === 0 ? (
          <EmptyState
            title="Data pemicu belum cukup"
            description={`Saat ini tercatat ${pattern.sampleSize} dari minimal ${pattern.minRequired} hari check-in berpemicu dalam ${pattern.windowDays} hari terakhir. Catat pemicu harianmu di Nyala agar pola terlihat akurat.`}
            action={
              <Button asChild variant="outline" className="min-h-11">
                <Link href="/check-in">Isi pemicu di Nyala</Link>
              </Button>
            }
          />
        ) : (
          <ul
            aria-label="Daftar frekuensi pemicu berdasarkan laporan mandiri"
            className="flex flex-col gap-3.5"
          >
            {pattern.topTriggers.map((item) => {
              const ratio =
                maxCount > 0 ? Math.max(0.08, item.count / maxCount) : 0.08;
              return (
                <li key={item.trigger} className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium text-foreground">
                      {formatTriggerLabel(item.trigger)}
                    </span>
                    <span className="tabular-nums-idr text-xs font-medium text-muted-foreground">
                      {item.count} kali tercatat
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    className="h-2 w-full overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className="h-full w-full origin-left rounded-full bg-primary transition-transform duration-500 ease-[var(--ease-pulih)]"
                      style={{ transform: `scaleX(${ratio})` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
