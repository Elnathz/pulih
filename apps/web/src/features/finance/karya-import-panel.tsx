"use client";

import * as React from "react";
import { Briefcase, Download } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldMessage } from "@/components/ui/field-message";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { formatDateTimeId, formatIdr } from "@/lib/format";
import type { KaryaImportItem } from "./constants";
import {
  financeErrorMessage,
  useImportKaryaPayment,
  useKaryaImports,
} from "./finance-api";

interface KaryaImportPanelProps {
  userId: string | null;
  localToday: string;
  onNotice: (message: string) => void;
}

function ImportDialog({
  item,
  userId,
  localToday,
  onClose,
  onNotice,
}: {
  item: KaryaImportItem;
  userId: string | null;
  localToday: string;
  onClose: () => void;
  onNotice: (message: string) => void;
}) {
  const importPayment = useImportKaryaPayment(userId);
  const [confirmed, setConfirmed] = React.useState(false);
  const [occurredOn, setOccurredOn] = React.useState(localToday);
  const [error, setError] = React.useState<string | null>(null);

  function submit() {
    setError(null);
    if (!confirmed) {
      setError("Centang konfirmasi dulu sebelum mengimpor.");
      return;
    }
    importPayment.mutate(
      { paymentId: item.paymentId, occurredOn },
      {
        onSuccess: (result) => {
          onClose();
          onNotice(
            result.alreadyImported
              ? "Pembayaran ini sudah ada di catatanmu, tidak ditambahkan dua kali."
              : "Pembayaran Karya diimpor ke catatan keuangan pribadimu.",
          );
        },
        onError: (mutationError) => setError(financeErrorMessage(mutationError)),
      },
    );
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogTitle>Impor pendapatan Karya</DialogTitle>
        <DialogDescription>
          {item.titleSnapshot} · {formatIdr(item.amountIdr)} terkonfirmasi{" "}
          {formatDateTimeId(item.confirmedAt)}.
        </DialogDescription>

        <Alert variant="muted">
          <AlertDescription>
            Mengimpor menambahkan satu transaksi pemasukan ke catatan
            keuanganmu. Impor ulang tidak menggandakan karena sistem mengenali
            sumbernya.
          </AlertDescription>
        </Alert>

        <FormField id="import-date" label="Tanggal transaksi">
          <Input
            id="import-date"
            type="date"
            max={localToday}
            value={occurredOn}
            disabled={importPayment.isPending}
            onChange={(event) => setOccurredOn(event.target.value)}
          />
        </FormField>

        <label className="flex items-start gap-3 text-sm text-foreground">
          <Checkbox
            checked={confirmed}
            disabled={importPayment.isPending}
            onChange={(event) => setConfirmed(event.target.checked)}
          />
          <span>
            Saya mengonfirmasi ingin memasukkan pendapatan ini ke catatan
            keuangan pribadi saya.
          </span>
        </label>

        {error ? (
          <FieldMessage invalid role="alert">
            {error}
          </FieldMessage>
        ) : null}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={importPayment.isPending}
            onClick={onClose}
          >
            Batal
          </Button>
          <Button
            type="button"
            className="min-h-11"
            disabled={importPayment.isPending}
            onClick={submit}
          >
            {importPayment.isPending ? "Mengimpor..." : "Impor ke catatan"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Optional Karya income import (`WBS 4.9` UI in `4.10`, `PRD FR-05.1`).
 * Sandbox payments and already-imported ones are disabled with an honest label;
 * the worker confirms explicitly before any import (handoff Farros 4.9).
 */
export function KaryaImportPanel({
  userId,
  localToday,
  onNotice,
}: KaryaImportPanelProps) {
  const importsQuery = useKaryaImports(userId, Boolean(userId));
  const [importing, setImporting] = React.useState<KaryaImportItem | null>(null);
  const items = importsQuery.data ?? [];

  return (
    <section
      aria-label="Pendapatan Karya"
      className="flex flex-col gap-3 rounded-2xl border border-border/65 bg-card p-4 shadow-[0_12px_26px_-12px_rgba(24,71,53,0.12),0_3px_10px_-3px_rgba(24,71,53,0.05)] sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
            <Briefcase className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Impor pendapatan Karya
            </h3>
            <p className="text-xs text-muted-foreground">
              Opsional, satu kali per pembayaran terkonfirmasi.
            </p>
          </div>
        </div>
      </div>

      {importsQuery.isLoading ? (
        <LoadingState label="Memuat pendapatan Karya..." rows={2} />
      ) : importsQuery.isError ? (
        <ErrorState
          title="Pendapatan Karya gagal dimuat"
          description={financeErrorMessage(importsQuery.error)}
          onRetry={() => void importsQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <p className="rounded-xl bg-background/75 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
          Setelah kamu mengonfirmasi penerimaan pembayaran Karya, itemnya muncul
          di sini untuk diimpor secara opsional.
        </p>
      ) : (
        <ul className="flex list-none flex-col divide-y divide-border/65">
          {items.map((item) => {
            const alreadyImported = Boolean(item.importedTransactionId);
            const sandbox = item.demoOnlySnapshot;
            const disabled = alreadyImported || sandbox || !item.canImport;
            return (
              <li
                key={item.paymentId}
                className="flex flex-col gap-2.5 py-3 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-semibold text-foreground">
                      {item.titleSnapshot}
                    </span>
                    {sandbox ? (
                      <Badge variant="outline" className="rounded-full text-[11px]">
                        Sandbox · tidak diimpor
                      </Badge>
                    ) : null}
                    {alreadyImported ? (
                      <Badge variant="secondary" className="rounded-full text-[11px]">
                        Sudah diimpor
                      </Badge>
                    ) : null}
                  </div>
                  <span className="tabular-nums-idr text-xs text-muted-foreground">
                    {formatIdr(item.amountIdr)} · dikonfirmasi{" "}
                    {formatDateTimeId(item.confirmedAt)}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-10 w-full shrink-0 rounded-xl sm:w-auto"
                  disabled={disabled}
                  onClick={() => setImporting(item)}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  {alreadyImported
                    ? "Sudah diimpor"
                    : sandbox
                      ? "Tidak tersedia (sandbox)"
                      : "Impor"}
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      {importing ? (
        <ImportDialog
          key={importing.paymentId}
          item={importing}
          userId={userId}
          localToday={localToday}
          onClose={() => setImporting(null)}
          onNotice={onNotice}
        />
      ) : null}
    </section>
  );
}
