"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LoadingState } from "@/components/shared/loading-state";
import { ErrorState } from "@/components/shared/error-state";
import { formatIdr } from "@/lib/format";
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

function AmountTile({
  label,
  amountIdr,
  tone,
  icon,
}: {
  label: string;
  amountIdr: string;
  tone: "income" | "expense" | "neutral" | "deficit";
  icon: ReactNode;
}) {
  const toneClass =
    tone === "income"
      ? "text-primary"
      : tone === "deficit" || tone === "expense"
        ? "text-destructive"
        : "text-foreground";
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border bg-card p-4">
      <span className="flex items-center gap-2 text-xs text-muted-foreground">
        {icon}
        {label}
      </span>
      <span className={`tabular-nums-idr text-lg font-semibold ${toneClass}`}>
        {amountIdr}
      </span>
    </div>
  );
}

function CategoryBars({ rows }: { rows: FinanceSummary["byCategory"] }) {
  // Ratios only, so integer division keeps money out of float math (AGENTS 7.4).
  const zero = BigInt(0);
  const hundred = BigInt(100);
  const totals = rows.map((row) => BigInt(row.totalIdr));
  const max = totals.reduce((acc, value) => (value > acc ? value : acc), zero);

  return (
    <ul className="flex list-none flex-col divide-y divide-border rounded-lg border border-border">
      {rows.map((row, index) => {
        const percent =
          max > zero ? Number((totals[index]! * hundred) / max) : 0;
        return (
          <li
            key={row.categoryId}
            className="flex flex-col gap-2 px-4 py-3"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm text-foreground">
                  {row.categoryLabel}
                </span>
                <span className="text-xs text-muted-foreground">
                  {DIRECTION_LABELS[row.direction]} · {row.count} transaksi
                  {row.isGamblingRelated ? " · privat" : ""}
                </span>
              </span>
              <span className="tabular-nums-idr shrink-0 text-sm font-medium text-foreground">
                {formatIdr(row.totalIdr)}
              </span>
            </div>
            <div
              aria-hidden="true"
              className="h-2 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                className={`h-full rounded-full ${
                  row.direction === "INCOME" ? "bg-primary" : "bg-destructive"
                }`}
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
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <AmountTile
          label="Pemasukan tercatat"
          amountIdr={formatIdr(summary.totalIncomeIdr)}
          tone="income"
          icon={<TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />}
        />
        <AmountTile
          label="Pengeluaran tercatat"
          amountIdr={formatIdr(summary.totalExpenseIdr)}
          tone="expense"
          icon={<TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />}
        />
        <AmountTile
          label={summary.isDeficit ? "Arus kas bersih (defisit)" : "Arus kas bersih"}
          amountIdr={formatIdr(summary.netCashflowIdr)}
          tone={summary.isDeficit ? "deficit" : "neutral"}
          icon={<Wallet className="h-3.5 w-3.5" aria-hidden="true" />}
        />
      </div>

      {summary.isDeficit ? (
        <Alert variant="destructive">
          <AlertDescription>
            Pengeluaran tercatat melebihi pemasukan pada periode ini. Angka
            defisit ditampilkan jujur apa adanya pada catatanmu.{" "}
            <Link
              href="/bantuan"
              className="font-medium underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Lihat kanal bantuan resmi
            </Link>
            .
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/40 p-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
          <span className="text-sm font-medium text-foreground">
            Pengeluaran terkait judi (privat)
          </span>
        </div>
        <p className="tabular-nums-idr text-lg font-semibold text-foreground">
          {formatIdr(summary.gamblingExpenseIdr)}
        </p>
        <p className="text-xs text-muted-foreground">
          Hanya terlihat olehmu. Angka ini tidak ditampilkan pada ringkasan
          mana pun yang bisa dibaca orang lain.
        </p>
      </div>

      {summary.byCategory.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium text-foreground">
            Rincian per kategori
          </h3>
          <CategoryBars rows={summary.byCategory} />
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Belum ada transaksi pada periode ini. Tambahkan transaksi pertamamu di
          tab Catatan.
        </p>
      )}

      <p className="text-xs text-muted-foreground">{summary.disclaimer}</p>
    </div>
  );
}

/**
 * Finance period summary (`WBS 4.10`, `PRD FR-05.1 / FR-05.4`). The disclaimer
 * and the honest deficit display are mandatory (AGENTS 9); gambling spending is
 * shown only in the user's own private card.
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
    <Card>
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <CardTitle className="text-lg">Ringkasan arus kas</CardTitle>
            <CardDescription>
              Catatan pribadi dari transaksi yang kamu masukkan, bukan saldo
              rekening bank atau dompet digital.
            </CardDescription>
          </div>
          <div
            className="flex gap-2"
            role="group"
            aria-label="Pilih periode ringkasan"
          >
            <button
              type="button"
              className="min-h-11 rounded-md border border-input px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:bg-secondary aria-pressed:text-foreground"
              aria-pressed={period === "BULAN_INI"}
              onClick={() => onPeriodChange("BULAN_INI")}
            >
              Bulan ini
            </button>
            <button
              type="button"
              className="min-h-11 rounded-md border border-input px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:bg-secondary aria-pressed:text-foreground"
              aria-pressed={period === "BULAN_LALU"}
              onClick={() => onPeriodChange("BULAN_LALU")}
            >
              Bulan lalu
            </button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Periode {periodRange.from} sampai {periodRange.to}
        </p>
      </CardHeader>
      <CardContent>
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
      </CardContent>
    </Card>
  );
}
