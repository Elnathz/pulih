"use client";

import * as React from "react";
import { Ban, PencilLine, Plus } from "lucide-react";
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
        className="min-h-11 w-fit"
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
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <CreateTransactionDialog
          userId={userId}
          localToday={localToday}
          onNotice={onNotice}
        />
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            className="size-5 rounded border-input accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            checked={includeVoided}
            onChange={(event) => setIncludeVoided(event.target.checked)}
          />
          Tampilkan yang dibatalkan
        </label>
      </div>

      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Saring berdasarkan jenis"
      >
        {DIRECTION_FILTERS.map((filter) => {
          const active = directionFilter === filter.value;
          return (
            <Button
              key={filter.value}
              type="button"
              size="sm"
              variant={active ? "default" : "outline"}
              className="min-h-11"
              aria-pressed={active}
              onClick={() => setDirectionFilter(filter.value)}
            >
              {filter.label}
            </Button>
          );
        })}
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
        <ul className="flex list-none flex-col divide-y divide-border rounded-lg border border-border">
          {transactions.map((transaction) => {
            const income = transaction.direction === "INCOME";
            const voided = Boolean(transaction.voidedAt);
            return (
              <li
                key={transaction.id}
                className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "text-sm font-medium text-foreground",
                        voided && "line-through",
                      )}
                    >
                      {transaction.category.label}
                    </span>
                    <Badge variant="outline">
                      {SOURCE_TYPE_LABELS[transaction.sourceType]}
                    </Badge>
                    {voided ? (
                      <Badge variant="destructive">Dibatalkan</Badge>
                    ) : null}
                  </div>
                  {transaction.note ? (
                    <span className="line-clamp-2 text-xs text-muted-foreground">
                      {transaction.note}
                    </span>
                  ) : null}
                  <span className="text-xs text-muted-foreground">
                    {formatDateId(transaction.occurredOn)} ·{" "}
                    {DIRECTION_LABELS[transaction.direction]}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <span
                    className={cn(
                      "tabular-nums-idr text-sm font-semibold",
                      income ? "text-primary" : "text-destructive",
                      voided && "text-muted-foreground line-through",
                    )}
                  >
                    {income ? "+" : "−"}
                    {formatIdr(transaction.amountIdr)}
                  </span>
                  {!voided ? (
                    <div className="flex gap-1">
                      {transaction.sourceType === "MANUAL" ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="min-h-11"
                          onClick={() => setCorrecting(transaction)}
                        >
                          <PencilLine className="h-4 w-4" aria-hidden="true" />
                          Koreksi
                        </Button>
                      ) : null}
                      {transaction.sourceType !== "DEBT" ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="min-h-11"
                          onClick={() => setVoiding(transaction)}
                        >
                          <Ban className="h-4 w-4" aria-hidden="true" />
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
