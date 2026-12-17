"use client";

import {
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Minus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDateId } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  getMonthBounds,
  getMonthKey,
  getStatusLabel,
  isFutureCivilDate,
  isWithinEditWindow,
  shiftMonthKey,
  type CheckinEntry,
  type GamblingStatus,
} from "./constants";

const WEEKDAY_LABELS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

interface RecoveryCalendarProps {
  monthKey: string;
  localToday: string;
  selectedDate: string;
  entriesByDate: ReadonlyMap<string, CheckinEntry>;
  isLoading: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
  onSelectDate: (isoDate: string) => void;
  onChangeMonth: (nextMonthKey: string) => void;
}

function StatusGlyph({ status }: { status: GamblingStatus | null }) {
  if (status === "NO") {
    return <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
  if (status === "YES") {
    return <CircleDot className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
  if (status === "SKIP") {
    return <Minus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
  return (
    <span className="text-[10px] leading-none text-muted-foreground" aria-hidden="true">
      ·
    </span>
  );
}

/**
 * Monthly check-in calendar (`Deliverable 2.4.2`): visually distinguishes
 * `NO`, `YES` (calm non-punitive), `SKIP`, and unfilled `unknown` days without
 * relying on color alone.
 */
export function RecoveryCalendar({
  monthKey,
  localToday,
  selectedDate,
  entriesByDate,
  isLoading,
  errorMessage = null,
  onRetry,
  onSelectDate,
  onChangeMonth,
}: RecoveryCalendarProps) {
  const { label, days, leadingEmptyCount } = getMonthBounds(monthKey);
  const currentMonthKey = getMonthKey(localToday);
  const canGoNext = monthKey < currentMonthKey;

  return (
    <Card>
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-lg">Kalender Nyala</CardTitle>
            <CardDescription>
              Klik tanggal untuk melihat detail atau koreksi (7 hari terakhir).
            </CardDescription>
          </div>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Bulan sebelumnya"
              onClick={() => onChangeMonth(shiftMonthKey(monthKey, -1))}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <span className="min-w-28 text-center text-sm font-medium text-foreground">
              {label}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Bulan berikutnya"
              disabled={!canGoNext}
              onClick={() => onChangeMonth(shiftMonthKey(monthKey, 1))}
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {isLoading ? (
          <p className="text-xs text-muted-foreground">Memuat riwayat bulan ini...</p>
        ) : null}
        {errorMessage ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-destructive/50 bg-background px-3 py-2 text-xs text-destructive"
          >
            <span>{errorMessage}</span>
            {onRetry ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11 text-xs text-foreground"
                onClick={onRetry}
              >
                Coba lagi
              </Button>
            ) : null}
          </div>
        ) : null}

        <div
          role="group"
          aria-label={`Kalender check-in ${label}`}
          className="grid grid-cols-7 gap-1 sm:gap-1.5"
        >
          {WEEKDAY_LABELS.map((weekday) => (
            <div
              key={weekday}
              className="py-1 text-center text-[11px] font-medium text-muted-foreground"
            >
              {weekday}
            </div>
          ))}

          {Array.from({ length: leadingEmptyCount }, (_, index) => (
            <div key={`empty-lead-${index}`} aria-hidden="true" />
          ))}

          {days.map((isoDate) => {
            const entry = entriesByDate.get(isoDate) ?? null;
            const future = isFutureCivilDate(isoDate, localToday);
            const editable = isWithinEditWindow(isoDate, localToday);
            const selected = isoDate === selectedDate;
            const dayNumber = isoDate.slice(8, 10).replace(/^0/, "");
            const statusText = entry
              ? getStatusLabel(entry.gamblingStatus)
              : future
                ? "Belum tiba"
                : "Belum diisi";

            return (
              <button
                key={isoDate}
                type="button"
                disabled={future}
                aria-pressed={selected}
                aria-label={`${formatDateId(isoDate)}: ${statusText}${editable ? ", dapat diisi atau dikoreksi" : ""}`}
                onClick={() => onSelectDate(isoDate)}
                className={cn(
                  "tabular-nums-idr flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg border px-1 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-40",
                  entry?.gamblingStatus === "NO" &&
                    "border-primary/45 bg-accent font-semibold text-primary",
                  entry?.gamblingStatus === "YES" &&
                    "border-warm-cta/50 bg-warm-cta/15 font-semibold text-warm-cta",
                  entry?.gamblingStatus === "SKIP" &&
                    "border-dashed border-border bg-muted/60 text-muted-foreground",
                  !entry &&
                    !future &&
                    "border-border/80 bg-card text-foreground hover:bg-muted/60",
                  selected && "ring-2 ring-primary ring-offset-1",
                )}
              >
                <span className="font-medium">{dayNumber}</span>
                <StatusGlyph status={entry?.gamblingStatus ?? null} />
              </button>
            );
          })}
        </div>

        <div
          aria-label="Keterangan status kalender"
          className="flex flex-wrap gap-x-4 gap-y-2 border-t border-border pt-3 text-xs text-muted-foreground"
        >
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex size-4 items-center justify-center rounded-xs border border-primary/45 bg-accent text-primary">
              <Check className="h-3 w-3" aria-hidden="true" />
            </span>
            <span>Bebas judi</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex size-4 items-center justify-center rounded-xs border border-warm-cta/50 bg-warm-cta/15 text-warm-cta">
              <CircleDot className="h-3 w-3" aria-hidden="true" />
            </span>
            <span>Kambuh (dicatat jujur)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex size-4 items-center justify-center rounded-xs border border-dashed border-border bg-muted/60 text-muted-foreground">
              <Minus className="h-3 w-3" aria-hidden="true" />
            </span>
            <span>Dilewati</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex size-4 items-center justify-center rounded-xs border border-border/80 bg-card text-muted-foreground" aria-hidden="true">
              ·
            </span>
            <span>Belum diisi (tidak dihitung abstinen)</span>
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
