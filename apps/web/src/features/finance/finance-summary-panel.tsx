"use client";

import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, ShieldCheck, Wallet } from "lucide-react";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { formatDateId, formatIdr } from "@/lib/format";
import { cn } from "@/lib/utils";
import { financeErrorMessage, useFinanceSummary } from "./finance-api";
import {
  DIRECTION_LABELS,
  type FinancePeriod,
  type FinanceSummary,
} from "./constants";

interface FinanceSummaryPanelProps {
  userId: string | null;
  period: FinancePeriod;
  onPeriodChange: (period: FinancePeriod) => void;
  periodRange: { from: string; to: string };
  enabled: boolean;
}

const SOFT_CARD =
  "rounded-2xl border border-border/65 bg-card shadow-[0_14px_32px_-12px_rgba(24,71,53,0.14),0_4px_12px_-3px_rgba(24,71,53,0.06)]";

function CategoryBars({ rows }: { rows: FinanceSummary["byCategory"] }) {
  // Ratios only, so integer division keeps money out of float math (AGENTS 7.4).
  const zero = BigInt(0);
  const hundred = BigInt(100);
  const totals = rows.map((row) => BigInt(row.totalIdr));
  const max = totals.reduce((acc, value) => (value > acc ? value : acc), zero);

  return (
    <ul className="grid list-none gap-x-8 gap-y-3 sm:grid-cols-2">
      {rows.map((row, index) => {
        const percent =
          max > zero ? Math.max(4, Number((totals[index]! * hundred) / max)) : 0;
        const isIncome = row.direction === "INCOME";
        return (
          <li key={row.categoryId} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="truncate text-sm font-medium text-foreground">
                  {row.categoryLabel}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {DIRECTION_LABELS[row.direction]} · {row.count} transaksi
                  {row.isGamblingRelated ? " · privat" : ""}
                </span>
              </div>
              <span className="tabular-nums-idr shrink-0 text-sm font-semibold text-foreground">
                {formatIdr(row.totalIdr)}
              </span>
            </div>
            <div
              aria-hidden="true"
              className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-300",
                  isIncome ? "bg-primary" : "bg-warm-cta",
                )}
                style={{ width: `${percent}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function SummaryBody({ summary }: { summary: FinanceSummary }) {
  const incomeVal = BigInt(summary.totalIncomeIdr);
  const expenseVal = BigInt(summary.totalExpenseIdr);
  const combined = incomeVal + expenseVal;
  const incomeShare =
    combined > BigInt(0) ? Number((incomeVal * BigInt(100)) / combined) : 0;

  return (
    <div className="flex flex-col gap-4">
      <div
        className={cn(
          "flex flex-col gap-4 rounded-2xl p-5 sm:p-6",
          summary.isDeficit
            ? "border border-warm-cta/35 bg-card text-foreground shadow-[0_14px_32px_-12px_rgba(142,74,31,0.16),0_4px_12px_-3px_rgba(142,74,31,0.07)]"
            : "bg-primary text-primary-foreground shadow-[var(--card-elevated-shadow)]",
        )}
      >
        <div className="grid gap-5 lg:grid-cols-12 lg:items-center">
          <div className="flex flex-col gap-1.5 lg:col-span-5">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 text-xs font-semibold",
                summary.isDeficit
                  ? "text-warm-cta"
                  : "text-primary-foreground/80",
              )}
            >
              <Wallet className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {summary.isDeficit
                  ? "Arus kas bersih (defisit)"
                  : "Arus kas bersih"}
              </span>
            </span>

            <p
              className={cn(
                "font-display tabular-nums-idr text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl",
                summary.isDeficit
                  ? "text-warm-cta"
                  : "text-primary-foreground",
              )}
            >
              {formatIdr(summary.netCashflowIdr)}
            </p>

            {combined > BigInt(0) ? (
              <div
                aria-hidden="true"
                className={cn(
                  "mt-1.5 flex h-1.5 w-full max-w-xs overflow-hidden rounded-full",
                  summary.isDeficit ? "bg-muted" : "bg-primary-foreground/20",
                )}
              >
                <div
                  className={cn(
                    "h-full",
                    summary.isDeficit ? "bg-primary" : "bg-secondary",
                  )}
                  style={{ width: `${incomeShare}%` }}
                />
                <div
                  className={cn(
                    "h-full",
                    summary.isDeficit
                      ? "bg-warm-cta"
                      : "bg-primary-foreground/45",
                  )}
                  style={{ width: `${100 - incomeShare}%` }}
                />
              </div>
            ) : null}
          </div>

          <div
            className={cn(
              "grid grid-cols-2 gap-4 border-t pt-4 sm:grid-cols-3 lg:col-span-7 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0",
              summary.isDeficit
                ? "border-border/70"
                : "border-primary-foreground/15",
            )}
          >
            <div className="flex min-w-0 flex-col gap-1">
              <span
                className={cn(
                  "inline-flex items-center gap-1 text-[11px] font-medium",
                  summary.isDeficit
                    ? "text-muted-foreground"
                    : "text-primary-foreground/75",
                )}
              >
                <ArrowDownLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">Pemasukan</span>
              </span>
              <span
                className={cn(
                  "tabular-nums-idr truncate text-base font-bold sm:text-lg",
                  summary.isDeficit
                    ? "text-primary"
                    : "text-primary-foreground",
                )}
              >
                {formatIdr(summary.totalIncomeIdr)}
              </span>
            </div>

            <div className="flex min-w-0 flex-col gap-1">
              <span
                className={cn(
                  "inline-flex items-center gap-1 text-[11px] font-medium",
                  summary.isDeficit
                    ? "text-muted-foreground"
                    : "text-primary-foreground/75",
                )}
              >
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">Pengeluaran</span>
              </span>
              <span
                className={cn(
                  "tabular-nums-idr truncate text-base font-bold sm:text-lg",
                  summary.isDeficit
                    ? "text-warm-cta"
                    : "text-primary-foreground",
                )}
              >
                {formatIdr(summary.totalExpenseIdr)}
              </span>
            </div>

            <div
              className={cn(
                "col-span-2 flex min-w-0 flex-col gap-0.5 border-t pt-3 sm:col-span-1 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0",
                summary.isDeficit
                  ? "border-border/65"
                  : "border-primary-foreground/15",
              )}
            >
              <span
                className={cn(
                  "inline-flex items-center gap-1 text-[11px] font-medium",
                  summary.isDeficit
                    ? "text-muted-foreground"
                    : "text-primary-foreground/75",
                )}
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">Pengeluaran terkait judi (privat)</span>
              </span>
              <span
                className={cn(
                  "tabular-nums-idr truncate text-base font-bold sm:text-lg",
                  summary.isDeficit
                    ? "text-foreground"
                    : "text-primary-foreground",
                )}
              >
                {formatIdr(summary.gamblingExpenseIdr)}
              </span>
              <span
                className={cn(
                  "text-[11px]",
                  summary.isDeficit
                    ? "text-muted-foreground"
                    : "text-primary-foreground/65",
                )}
              >
                Hanya terlihat olehmu
              </span>
            </div>
          </div>
        </div>

        {summary.isDeficit ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 border-t border-border/65 pt-3 text-xs text-muted-foreground"
          >
            <span>
              Pengeluaran tercatat melebihi pemasukan pada periode ini.
            </span>
            <Link
              href="/bantuan"
              className="font-semibold text-warm-cta underline decoration-warm-cta/45 underline-offset-4 transition-colors hover:decoration-warm-cta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Lihat kanal bantuan resmi
            </Link>
          </div>
        ) : null}
      </div>

      {summary.byCategory.length > 0 ? (
        <div className={cn(SOFT_CARD, "flex flex-col gap-3.5 p-4 sm:p-5")}>
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground">
              Rincian per kategori
            </h3>
            {summary.activeCount > 0 ? (
              <span className="tabular-nums-idr text-xs text-muted-foreground">
                {summary.activeCount} catatan aktif
              </span>
            ) : null}
          </div>
          <CategoryBars rows={summary.byCategory} />
        </div>
      ) : null}

      <p className="px-1 text-xs text-muted-foreground">{summary.disclaimer}</p>
    </div>
  );
}

/**
 * Finance period summary (`WBS 4.10`, `PRD FR-05.1 / FR-05.4`). The disclaimer
 * and the honest deficit display are mandatory (AGENTS 9); gambling spending is
 * shown only in the user's own private column.
 */
export function FinanceSummaryPanel({
  userId,
  period,
  onPeriodChange,
  periodRange,
  enabled,
}: FinanceSummaryPanelProps) {
  const summaryQuery = useFinanceSummary(userId, periodRange, enabled);

  return (
    <section
      aria-label="Ringkasan arus kas"
      className="dash-card-enter flex flex-col gap-3.5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-display text-base font-bold tracking-tight text-foreground sm:text-lg">
            Ringkasan arus kas
          </h2>
          <p className="text-xs text-muted-foreground">
            {formatDateId(periodRange.from)} sampai {formatDateId(periodRange.to)}
          </p>
        </div>

        <div
          className="grid grid-cols-2 gap-1 rounded-xl bg-card p-1 ring-1 ring-border/75 sm:inline-flex"
          role="group"
          aria-label="Pilih periode ringkasan"
        >
          <button
            type="button"
            className={cn(
              "min-h-10 rounded-lg px-3.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:text-sm",
              period === "BULAN_INI"
                ? "bg-primary text-primary-foreground shadow-[var(--control-shadow)]"
                : "text-muted-foreground hover:text-foreground",
            )}
            aria-pressed={period === "BULAN_INI"}
            onClick={() => onPeriodChange("BULAN_INI")}
          >
            Bulan ini
          </button>
          <button
            type="button"
            className={cn(
              "min-h-10 rounded-lg px-3.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:text-sm",
              period === "BULAN_LALU"
                ? "bg-primary text-primary-foreground shadow-[var(--control-shadow)]"
                : "text-muted-foreground hover:text-foreground",
            )}
            aria-pressed={period === "BULAN_LALU"}
            onClick={() => onPeriodChange("BULAN_LALU")}
          >
            Bulan lalu
          </button>
        </div>
      </div>

      {summaryQuery.isLoading ? (
        <LoadingState label="Memuat ringkasan keuangan..." />
      ) : summaryQuery.isError ? (
        <ErrorState
          title="Ringkasan gagal dimuat"
          description={financeErrorMessage(summaryQuery.error)}
          onRetry={() => void summaryQuery.refetch()}
        />
      ) : summaryQuery.data ? (
        <SummaryBody summary={summaryQuery.data} />
      ) : null}
    </section>
  );
}
