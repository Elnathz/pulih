"use client";

import * as React from "react";
import { ArrowDownLeft, ArrowUpRight, Ban, PencilLine, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldMessage } from "@/components/ui/field-message";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { formatDateId, formatIdr } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  DIRECTION_LABELS,
  SOURCE_TYPE_LABELS,
  type FinanceTransaction,
  type TransactionDirection,
} from "./constants";
import {
  financeErrorMessage,
  useFinanceTransactions,
  useVoidTransaction,
} from "./finance-api";
import { TransactionForm } from "./transaction-form";
import { VoidReasonDialog } from "./void-reason-dialog";

interface TransactionPanelProps {
  userId: string | null;
  localToday: string;
  periodRange: { from: string; to: string };
  onNotice: (message: string) => void;
}

type DirectionFilter = "ALL" | TransactionDirection;

const DIRECTION_FILTERS: ReadonlyArray<{
  value: DirectionFilter;
  label: string;
}> = [
  { value: "ALL", label: "Semua" },
  { value: "INCOME", label: "Pemasukan" },
  { value: "EXPENSE", label: "Pengeluaran" },
];

function VoidTransactionDialog({
  transaction,
  userId,
  onClose,
  onNotice,
}: {
  transaction: FinanceTransaction;
  userId: string | null;
  onClose: () => void;
  onNotice: (message: string) => void;
}) {
  const voidTransaction = useVoidTransaction(userId);
  const [error, setError] = React.useState<string | null>(null);

  return (
    <VoidReasonDialog
      title="Batalkan transaksi"
      description={`${transaction.category.label} · ${formatIdr(
        transaction.amountIdr,
      )} pada ${formatDateId(
        transaction.occurredOn,
      )}. Transaksi tidak dihapus, hanya ditandai batal agar tidak dihitung.`}
      confirmLabel="Batalkan transaksi"
      pending={voidTransaction.isPending}
      errorMessage={error}
      onClose={onClose}
      onConfirm={(reason) => {
        setError(null);
        voidTransaction.mutate(
          { id: transaction.id, reason },
          {
            onSuccess: () => {
              onClose();
              onNotice(
                "Transaksi dibatalkan. Jejak koreksi tetap tersimpan tanpa mengurangi total ganda.",
              );
            },
            onError: (mutationError) =>
              setError(financeErrorMessage(mutationError)),
          },
        );
      }}
    />
  );
}

function CreateTransactionDialog({
  userId,
  localToday,
  onNotice,
}: {
  userId: string | null;
  localToday: string;
  onNotice: (message: string) => void;
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        type="button"
        className="min-h-11 w-full rounded-xl font-semibold shadow-[var(--control-shadow)] sm:w-fit"
        onClick={() => setOpen(true)}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Catat transaksi
      </Button>
      <DialogContent>
        <DialogTitle>Catat transaksi</DialogTitle>
        <DialogDescription>
          Pemasukan atau pengeluaran manual dalam Rupiah. Nominal dan arah
          ditentukan di sini, bukan saldo bank.
        </DialogDescription>
        <TransactionForm
          userId={userId}
          localToday={localToday}
          onSubmitted={(message) => {
            setOpen(false);
            onNotice(message);
          }}
          onCancel={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

/**
 * Transaction ledger with filters and correction (`WBS 4.10`, `PRD FR-05.1`).
 * Void keeps an audit trail; correction records a replacement atomically.
 */
export function TransactionPanel({
  userId,
  localToday,
  periodRange,
  onNotice,
}: TransactionPanelProps) {
  const [directionFilter, setDirectionFilter] =
    React.useState<DirectionFilter>("ALL");
  const [includeVoided, setIncludeVoided] = React.useState(false);
  const [correcting, setCorrecting] = React.useState<FinanceTransaction | null>(
    null,
  );
  const [voiding, setVoiding] = React.useState<FinanceTransaction | null>(null);

  const transactionsQuery = useFinanceTransactions(
    userId,
    {
      from: periodRange.from,
      to: periodRange.to,
      direction: directionFilter === "ALL" ? undefined : directionFilter,
      includeVoided,
    },
    Boolean(userId),
  );

  const transactions = React.useMemo(
    () => (transactionsQuery.data?.pages ?? []).flatMap((page) => page.items),
    [transactionsQuery.data],
  );

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border/65 bg-card p-4 shadow-[0_14px_32px_-12px_rgba(24,71,53,0.14),0_4px_12px_-3px_rgba(24,71,53,0.06)] sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <CreateTransactionDialog
            userId={userId}
            localToday={localToday}
            onNotice={onNotice}
          />
          <div
            className="grid grid-cols-3 gap-1 rounded-xl bg-background p-1 ring-1 ring-border/70 sm:inline-flex"
            role="group"
            aria-label="Saring berdasarkan jenis"
          >
            {DIRECTION_FILTERS.map((filter) => {
              const active = directionFilter === filter.value;
              return (
                <button
                  key={filter.value}
                  type="button"
                  className={cn(
                    "min-h-9 rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:text-[13px]",
                    active
                      ? "bg-primary text-primary-foreground shadow-[var(--control-shadow)]"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                  aria-pressed={active}
                  onClick={() => setDirectionFilter(filter.value)}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex min-h-10 cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground">
          <input
            type="checkbox"
            className="size-4 rounded border-input accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            checked={includeVoided}
            onChange={(event) => setIncludeVoided(event.target.checked)}
          />
          Tampilkan yang dibatalkan
        </label>
      </div>

      {transactionsQuery.isLoading ? (
        <LoadingState label="Memuat catatan transaksi..." rows={4} />
      ) : transactionsQuery.isError ? (
        <ErrorState
          title="Catatan transaksi gagal dimuat"
          description={financeErrorMessage(transactionsQuery.error)}
          onRetry={() => void transactionsQuery.refetch()}
        />
      ) : transactions.length === 0 ? (
        <EmptyState
          title="Belum ada transaksi pada periode ini"
          description="Catat pemasukan atau pengeluaran pertama agar ringkasan dan tujuan danamu terisi."
        />
      ) : (
        <ul className="flex list-none flex-col divide-y divide-border/65">
          {transactions.map((transaction) => {
            const income = transaction.direction === "INCOME";
            const voided = Boolean(transaction.voidedAt);
            const showSourceBadge = transaction.sourceType !== "MANUAL";
            return (
              <li
                key={transaction.id}
                className="flex flex-col gap-2.5 py-3.5 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl",
                      voided
                        ? "bg-muted text-muted-foreground"
                        : income
                          ? "bg-secondary text-primary"
                          : "bg-warm-cta/12 text-warm-cta",
                    )}
                  >
                    {income ? (
                      <ArrowDownLeft className="h-4 w-4" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4" />
                    )}
                  </span>

                  <div className="flex min-w-0 flex-col gap-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={cn(
                          "text-sm font-semibold text-foreground",
                          voided && "text-muted-foreground line-through",
                        )}
                      >
                        {transaction.category.label}
                      </span>
                      {showSourceBadge ? (
                        <Badge variant="outline" className="rounded-full text-[11px]">
                          {SOURCE_TYPE_LABELS[transaction.sourceType]}
                        </Badge>
                      ) : null}
                      {voided ? (
                        <Badge variant="destructive" className="rounded-full text-[11px]">
                          Dibatalkan
                        </Badge>
                      ) : null}
                    </div>
                    {transaction.note ? (
                      <span className="line-clamp-1 text-xs text-muted-foreground">
                        {transaction.note}
                      </span>
                    ) : null}
                    <span className="text-[11px] text-muted-foreground">
                      {formatDateId(transaction.occurredOn)} ·{" "}
                      {DIRECTION_LABELS[transaction.direction]}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pl-12 sm:justify-end sm:gap-3 sm:pl-0">
                  <span
                    className={cn(
                      "tabular-nums-idr text-sm font-bold sm:text-[15px]",
                      income ? "text-primary" : "text-foreground",
                      voided && "text-muted-foreground line-through",
                    )}
                  >
                    {income ? "+" : "−"}
                    {formatIdr(transaction.amountIdr)}
                  </span>
                  {!voided ? (
                    <div className="flex items-center gap-1">
                      {transaction.sourceType === "MANUAL" ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="min-h-10 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-foreground"
                          onClick={() => setCorrecting(transaction)}
                        >
                          <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
                          Koreksi
                        </Button>
                      ) : null}
                      {transaction.sourceType !== "DEBT" ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="min-h-10 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-destructive"
                          onClick={() => setVoiding(transaction)}
                        >
                          <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                          Batalkan
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {transactionsQuery.hasNextPage ? (
        <div>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={transactionsQuery.isFetchingNextPage}
            onClick={() => void transactionsQuery.fetchNextPage()}
          >
            {transactionsQuery.isFetchingNextPage
              ? "Memuat..."
              : "Muat transaksi lama"}
          </Button>
        </div>
      ) : null}

      {correcting ? (
        <Dialog
          open
          onOpenChange={(open) => (!open ? setCorrecting(null) : undefined)}
        >
          <DialogContent>
            <DialogTitle>Koreksi transaksi</DialogTitle>
            <DialogDescription>
              Transaksi lama dibatalkan dan diganti dengan nilai baru dalam satu
              langkah, jadi total tidak dihitung dua kali.
            </DialogDescription>
            <TransactionForm
              key={correcting.id}
              userId={userId}
              localToday={localToday}
              replaceOf={{
                id: correcting.id,
                direction: correcting.direction,
                categoryId: correcting.category.id,
                amountIdr: correcting.amountIdr,
                occurredOn: correcting.occurredOn,
                note: correcting.note ?? "",
              }}
              onSubmitted={(message) => {
                setCorrecting(null);
                onNotice(message);
              }}
              onCancel={() => setCorrecting(null)}
            />
          </DialogContent>
        </Dialog>
      ) : null}

      {voiding ? (
        <VoidTransactionDialog
          key={voiding.id}
          transaction={voiding}
          userId={userId}
          onClose={() => setVoiding(null)}
          onNotice={onNotice}
        />
      ) : null}

      {transactionsQuery.isFetchNextPageError ? (
        <FieldMessage invalid role="alert">
          Gagal memuat transaksi berikutnya. Coba lagi.
        </FieldMessage>
      ) : null}
    </div>
  );
}
