"use client";

import type * as React from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Minus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
  type RecoverySummary,
} from "./constants";

const WEEKDAY_LABELS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

const SOFT_CARD_SURFACE =
  "rounded-2xl border border-border/65 bg-card shadow-[0_14px_32px_-12px_rgba(24,71,53,0.16),0_4px_12px_-3px_rgba(24,71,53,0.07)]";

const INTERACTIVE_MINI_CARD =
  "rounded-2xl border border-border/65 bg-card shadow-[0_12px_26px_-12px_rgba(24,71,53,0.15),0_3px_10px_-3px_rgba(24,71,53,0.06)] transition-[border-color,box-shadow,transform] duration-200 ease-[var(--ease-pulih)] hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-[0_18px_36px_-14px_rgba(24,71,53,0.2),0_6px_12px_-4px_rgba(24,71,53,0.09)]";

interface RecoveryCalendarProps {
  monthKey: string;
  localToday: string;
  selectedDate: string;
  entriesByDate: ReadonlyMap<string, CheckinEntry>;
  summary?: RecoverySummary;
  isLoading: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
  onSelectDate: (isoDate: string) => void;
  onChangeMonth: (nextMonthKey: string) => void;
}

function StatusGlyph({ status }: { status: GamblingStatus | null }) {
  if (status === "NO") {
    return <Check className="h-3 w-3 shrink-0 stroke-[3]" aria-hidden="true" />;
  }
  if (status === "YES") {
    return <CircleDot className="h-3 w-3 shrink-0" aria-hidden="true" />;
  }
  if (status === "SKIP") {
    return <Minus className="h-3 w-3 shrink-0" aria-hidden="true" />;
  }
  return (
    <span className="text-[10px] leading-none text-muted-foreground" aria-hidden="true">
      ·
    </span>
  );
}

/**
 * Monthly check-in calendar (`Deliverable 2.4.2`) with solid semantic status
 * markers, transparent breakdown cards, and connected streak pills.
 */
export function RecoveryCalendar({
  monthKey,
  localToday,
  selectedDate,
  entriesByDate,
  summary,
  isLoading,
  errorMessage = null,
  onRetry,
  onSelectDate,
  onChangeMonth,
}: RecoveryCalendarProps) {
  const { label, days, leadingEmptyCount } = getMonthBounds(monthKey);
  const currentMonthKey = getMonthKey(localToday);
  const canGoNext = monthKey < currentMonthKey;

  const showBreakdown = Boolean(summary && summary.totalCheckins > 0);
  const cleanRatio =
    summary && summary.totalCheckins > 0
      ? Math.round((summary.confirmedNoDays / summary.totalCheckins) * 100)
      : null;

  return (
    <section
      aria-label="Ringkasan dan Kalender Nyala"
      style={{ "--dash-delay": "100ms" } as React.CSSProperties}
      className="dash-card-enter flex flex-col gap-3.5"
    >
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-foreground">
            {label}
          </h2>
          <p className="text-xs text-muted-foreground">
            Klik tanggal untuk detail atau koreksi 7 hari terakhir.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Bulan sebelumnya"
            className="h-9 w-9 rounded-xl border-border/75 bg-card shadow-[0_4px_12px_-6px_rgba(24,71,53,0.16)]"
            onClick={() => onChangeMonth(shiftMonthKey(monthKey, -1))}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Bulan berikutnya"
            disabled={!canGoNext}
            className="h-9 w-9 rounded-xl border-border/75 bg-card shadow-[0_4px_12px_-6px_rgba(24,71,53,0.16)]"
            onClick={() => onChangeMonth(shiftMonthKey(monthKey, 1))}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {showBreakdown && summary ? (
        <div className="grid grid-cols-2 gap-3">
          <div
            className={cn(
              INTERACTIVE_MINI_CARD,
              "relative flex flex-col justify-between gap-2.5 p-4",
            )}
          >
            {cleanRatio !== null && cleanRatio >= 50 ? (
              <span className="tabular-nums-idr absolute -top-2.5 right-3 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold tracking-wide text-primary-foreground shadow-[0_4px_10px_-4px_rgba(24,71,53,0.45)]">
                {cleanRatio}% bebas judi
              </span>
            ) : null}
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-[0_6px_14px_-6px_rgba(24,71,53,0.45)]">
                <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
              </span>
              <span
                style={{ "--pop-delay": "140ms" } as React.CSSProperties}
                className="metric-pop font-display tabular-nums-idr text-xl font-bold tracking-tight text-foreground"
              >
                {summary.confirmedNoDays} hari
              </span>
            </div>
            <p className="text-xs font-medium text-muted-foreground">
              Bebas judi tercatat
            </p>
          </div>

          <div
            className={cn(
              INTERACTIVE_MINI_CARD,
              "flex flex-col justify-between gap-2 p-4",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">Dilewati</span>
              <span className="font-display tabular-nums-idr text-sm font-bold text-foreground">
                {summary.skippedDays} hari
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2">
              <span className="text-xs text-muted-foreground">Kosong</span>
              <span className="font-display tabular-nums-idr text-sm font-bold text-foreground">
                {summary.emptyDays} hari
              </span>
            </div>
          </div>
        </div>
      ) : null}

      <div className={cn(SOFT_CARD_SURFACE, "flex flex-col gap-4 p-4 sm:p-5")}>
        {isLoading ? (
          <p className="text-xs text-muted-foreground">
            Memuat riwayat bulan ini...
          </p>
        ) : null}
        {errorMessage ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/50 bg-background px-3 py-2 text-xs text-destructive"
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
          className="grid grid-cols-7 gap-y-2"
        >
          {WEEKDAY_LABELS.map((weekday) => (
            <div
              key={weekday}
              className="pb-1 text-center text-[11px] font-semibold text-muted-foreground"
            >
              {weekday}
            </div>
          ))}

          {Array.from({ length: leadingEmptyCount }, (_, index) => (
            <div key={`empty-lead-${index}`} aria-hidden="true" />
          ))}

          {days.map((isoDate, dayIndex) => {
            const entry = entriesByDate.get(isoDate) ?? null;
            const future = isFutureCivilDate(isoDate, localToday);
            const editable = isWithinEditWindow(isoDate, localToday);
            const selected = isoDate === selectedDate;
            const isToday = isoDate === localToday;
            const dayNumber = isoDate.slice(8, 10).replace(/^0/, "");
            const statusText = entry
              ? getStatusLabel(entry.gamblingStatus)
              : future
                ? "Belum tiba"
                : "Belum diisi";

            const isClean = entry?.gamblingStatus === "NO";
            const isRelapse = entry?.gamblingStatus === "YES";
            const isSkip = entry?.gamblingStatus === "SKIP";

            const colIndex = (leadingEmptyCount + dayIndex) % 7;
            const prevClean =
              isClean &&
              colIndex > 0 &&
              dayIndex > 0 &&
              entriesByDate.get(days[dayIndex - 1]!)?.gamblingStatus === "NO";
            const nextClean =
              isClean &&
              colIndex < 6 &&
              dayIndex < days.length - 1 &&
              entriesByDate.get(days[dayIndex + 1]!)?.gamblingStatus === "NO";

            return (
              <div
                key={isoDate}
                style={{ "--day-delay": `${Math.min(dayIndex * 10, 220)}ms` } as React.CSSProperties}
                className="day-pop relative flex items-center justify-center py-0.5"
              >
                {isClean ? (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute inset-y-0.5 bg-primary shadow-[0_8px_16px_-8px_rgba(24,71,53,0.48)] transition-colors",
                      !prevClean && !nextClean && "inset-x-1 rounded-full",
                      !prevClean && nextClean && "left-1 right-0 rounded-l-full",
                      prevClean && nextClean && "inset-x-0 rounded-none",
                      prevClean && !nextClean && "left-0 right-1 rounded-r-full",
                    )}
                  />
                ) : null}

                <button
                  type="button"
                  disabled={future}
                  aria-pressed={selected}
                  aria-label={`${formatDateId(isoDate)}: ${statusText}${editable ? ", dapat diisi atau dikoreksi" : ""}`}
                  onClick={() => onSelectDate(isoDate)}
                  className={cn(
                    "tabular-nums-idr relative z-10 flex min-h-12 w-full flex-col items-center justify-center gap-0.5 px-1 py-1 text-xs transition-[transform,background-color,color,box-shadow] duration-150 hover:scale-[1.04] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:scale-100",
                    isClean &&
                      "rounded-full font-bold text-primary-foreground",
                    isRelapse &&
                      "mx-1 rounded-full bg-warm-cta font-bold text-warm-cta-foreground shadow-[0_8px_16px_-8px_rgba(142,74,31,0.55)] hover:brightness-110",
                    isSkip &&
                      "mx-1 rounded-full border border-border bg-muted font-medium text-foreground hover:bg-muted/80",
                    !entry &&
                      !future &&
                      (isToday
                        ? "mx-1 rounded-full border border-primary bg-secondary font-bold text-primary hover:bg-accent"
                        : "mx-1 rounded-full text-foreground hover:bg-muted"),
                    selected &&
                      (isRelapse
                        ? "ring-2 ring-warm-cta ring-offset-2 ring-offset-card"
                        : "ring-2 ring-primary ring-offset-2 ring-offset-card"),
                  )}
                >
                  <span className="leading-none">{dayNumber}</span>
                  <StatusGlyph status={entry?.gamblingStatus ?? null} />
                </button>
              </div>
            );
          })}
        </div>

        <div
          aria-label="Keterangan status kalender"
          className="flex flex-wrap gap-x-3.5 gap-y-2 border-t border-border/70 pt-3 text-[11px] text-muted-foreground"
        >
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
            </span>
            <span>Bebas judi</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex size-4 items-center justify-center rounded-full bg-warm-cta text-warm-cta-foreground">
              <CircleDot className="h-2.5 w-2.5" aria-hidden="true" />
            </span>
            <span>Kambuh (jujur)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex size-4 items-center justify-center rounded-full border border-border bg-muted text-foreground">
              <Minus className="h-2.5 w-2.5" aria-hidden="true" />
            </span>
            <span>Dilewati</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-flex size-4 items-center justify-center rounded-full border border-border bg-card text-muted-foreground"
              aria-hidden="true"
            >
              ·
            </span>
            <span>Belum diisi</span>
          </span>
        </div>
      </div>
    </section>
  );
}
