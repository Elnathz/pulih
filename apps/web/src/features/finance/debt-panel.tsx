"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Calculator, Plus, Wallet } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldMessage } from "@/components/ui/field-message";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { formatDateId, formatIdr } from "@/lib/format";
import {
  DEBT_STATUS_LABELS,
  toIdrPayload,
  type Debt,
  type DebtPayment,
  type DebtProjection,
} from "./constants";
import {
  financeErrorMessage,
  useCreateDebt,
  useDebtProjection,
  useFinanceDebts,
  useRecordDebtPayment,
  useVoidDebtPayment,
} from "./finance-api";
import {
  debtFormSchema,
  debtPaymentFormSchema,
  type DebtFormValues,
  type DebtPaymentFormValues,
} from "./schema";
import { VoidReasonDialog } from "./void-reason-dialog";

interface DebtPanelProps {
  userId: string | null;
  localToday: string;
  onNotice: (message: string) => void;
}

function CreateDebtDialog({
  userId,
  onNotice,
}: {
  userId: string | null;
  onNotice: (message: string) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const createDebt = useCreateDebt(userId);
  const [formError, setFormError] = React.useState<string | null>(null);

  const form = useForm<DebtFormValues>({
    resolver: zodResolver(debtFormSchema()),
    defaultValues: {
      creditorAlias: "",
      initialAmountInput: "",
      interestBpsInput: "",
      feesInput: "",
      dueOn: "",
    },
  });

  const submit = form.handleSubmit((values) => {
    setFormError(null);
    const initialAmountIdr = toIdrPayload(values.initialAmountInput, false);
    if (!initialAmountIdr) {
      form.setError("initialAmountInput", {
        message: "Nominal utang harus lebih dari nol.",
      });
      return;
    }
    const feesIdr = values.feesInput.trim()
      ? toIdrPayload(values.feesInput, true)
      : null;
    if (feesIdr === null && values.feesInput.trim()) {
      form.setError("feesInput", { message: "Biaya awal harus angka bulat." });
      return;
    }
    const interestBps = values.interestBpsInput.trim()
      ? Number(values.interestBpsInput)
      : undefined;

    createDebt.mutate(
      {
        creditorAlias: values.creditorAlias.trim(),
        initialAmountIdr,
        ...(interestBps !== undefined ? { interestBps } : {}),
        ...(feesIdr !== null ? { feesIdr } : {}),
        ...(values.dueOn.trim() ? { dueOn: values.dueOn.trim() } : {}),
      },
      {
        onSuccess: () => {
          setOpen(false);
          form.reset();
          onNotice("Utang tercatat. Alias kreditur disimpan terenkripsi.");
        },
        onError: (error) => setFormError(financeErrorMessage(error)),
      },
    );
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        type="button"
        className="min-h-11 w-full rounded-xl font-semibold shadow-[var(--control-shadow)] sm:w-fit"
        onClick={() => setOpen(true)}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Catat utang
      </Button>
      <DialogContent>
        <DialogTitle>Catat utang</DialogTitle>
        <DialogDescription>
          Pakai alias, bukan nama lengkap atau nomor rekening. Alias dienkripsi
          dan tidak pernah masuk log.
        </DialogDescription>
        <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
          <FormField
            id="debt-alias"
            label="Alias kreditur"
            hint="Contoh: Koperasi kantor, saudara A."
            error={form.formState.errors.creditorAlias?.message}
          >
            <Input
              id="debt-alias"
              maxLength={80}
              disabled={createDebt.isPending}
              aria-invalid={
                form.formState.errors.creditorAlias ? true : undefined
              }
              {...form.register("creditorAlias")}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="debt-initial"
              label="Saldo awal (Rp)"
              error={form.formState.errors.initialAmountInput?.message}
            >
              <Input
                id="debt-initial"
                inputMode="numeric"
                placeholder="6000000"
                disabled={createDebt.isPending}
                aria-invalid={
                  form.formState.errors.initialAmountInput ? true : undefined
                }
                {...form.register("initialAmountInput")}
              />
            </FormField>
            <FormField
              id="debt-due"
              label="Jatuh tempo (opsional)"
              error={form.formState.errors.dueOn?.message}
            >
              <Input
                id="debt-due"
                type="date"
                disabled={createDebt.isPending}
                aria-invalid={form.formState.errors.dueOn ? true : undefined}
                {...form.register("dueOn")}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="debt-interest"
              label="Bunga (basis poin, opsional)"
              hint="500 = 5%. Kosongkan bila tidak diketahui."
              error={form.formState.errors.interestBpsInput?.message}
            >
              <Input
                id="debt-interest"
                inputMode="numeric"
                placeholder="0"
                disabled={createDebt.isPending}
                aria-invalid={
                  form.formState.errors.interestBpsInput ? true : undefined
                }
                {...form.register("interestBpsInput")}
              />
            </FormField>
            <FormField
              id="debt-fees"
              label="Biaya awal (Rp, opsional)"
              error={form.formState.errors.feesInput?.message}
            >
              <Input
                id="debt-fees"
                inputMode="numeric"
                placeholder="0"
                disabled={createDebt.isPending}
                aria-invalid={form.formState.errors.feesInput ? true : undefined}
                {...form.register("feesInput")}
              />
            </FormField>
          </div>

          {formError ? (
            <FieldMessage invalid role="alert">
              {formError}
            </FieldMessage>
          ) : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={createDebt.isPending}
              onClick={() => setOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              className="min-h-11"
              disabled={createDebt.isPending}
            >
              {createDebt.isPending ? "Menyimpan..." : "Simpan utang"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PaymentDialog({
  debt,
  userId,
  localToday,
  onClose,
  onNotice,
}: {
  debt: Debt;
  userId: string | null;
  localToday: string;
  onClose: () => void;
  onNotice: (message: string) => void;
}) {
  const recordPayment = useRecordDebtPayment(userId);
  const [formError, setFormError] = React.useState<string | null>(null);
  const form = useForm<DebtPaymentFormValues>({
    resolver: zodResolver(debtPaymentFormSchema(localToday)),
    defaultValues: {
      principalInput: "",
      interestInput: "",
      feeInput: "",
      paidOn: localToday,
      note: "",
    },
  });

  const submit = form.handleSubmit((values) => {
    setFormError(null);
    const principalIdr = toIdrPayload(values.principalInput, false);
    if (!principalIdr) {
      form.setError("principalInput", {
        message: "Pokok pembayaran harus lebih dari nol.",
      });
      return;
    }
    const interestIdr = toIdrPayload(values.interestInput, true) ?? "0";
    const feeIdr = toIdrPayload(values.feeInput, true) ?? "0";
    const note = values.note.trim();

    recordPayment.mutate(
      {
        debtId: debt.id,
        payload: {
          principalIdr,
          interestIdr,
          feeIdr,
          paidOn: values.paidOn,
          ...(note.length > 0 ? { note } : {}),
        },
      },
      {
        onSuccess: () => {
          onClose();
          onNotice(
            "Pembayaran tercatat sebagai satu transaksi pengeluaran dan mengurangi sisa pokok.",
          );
        },
        onError: (error) => setFormError(financeErrorMessage(error)),
      },
    );
  });

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogTitle>Catat pembayaran</DialogTitle>
        <DialogDescription>
          {debt.creditorAlias} · sisa pokok {formatIdr(debt.outstandingIdr)}.
          Pembayaran tidak boleh melebihi sisa pokok tercatat.
        </DialogDescription>
        <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
          <FormField
            id="pay-principal"
            label="Pokok dibayar (Rp)"
            error={form.formState.errors.principalInput?.message}
          >
            <Input
              id="pay-principal"
              inputMode="numeric"
              placeholder="750000"
              disabled={recordPayment.isPending}
              aria-invalid={
                form.formState.errors.principalInput ? true : undefined
              }
              {...form.register("principalInput")}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="pay-interest"
              label="Bunga (Rp, opsional)"
              error={form.formState.errors.interestInput?.message}
            >
              <Input
                id="pay-interest"
                inputMode="numeric"
                placeholder="0"
                disabled={recordPayment.isPending}
                aria-invalid={
                  form.formState.errors.interestInput ? true : undefined
                }
                {...form.register("interestInput")}
              />
            </FormField>
            <FormField
              id="pay-fee"
              label="Biaya (Rp, opsional)"
              error={form.formState.errors.feeInput?.message}
            >
              <Input
                id="pay-fee"
                inputMode="numeric"
                placeholder="0"
                disabled={recordPayment.isPending}
                aria-invalid={form.formState.errors.feeInput ? true : undefined}
                {...form.register("feeInput")}
              />
            </FormField>
          </div>

          <FormField
            id="pay-date"
            label="Tanggal bayar"
            error={form.formState.errors.paidOn?.message}
          >
            <Input
              id="pay-date"
              type="date"
              max={localToday}
              disabled={recordPayment.isPending}
              aria-invalid={form.formState.errors.paidOn ? true : undefined}
              {...form.register("paidOn")}
            />
          </FormField>

          <FormField
            id="pay-note"
            label="Catatan (opsional)"
            error={form.formState.errors.note?.message}
          >
            <Textarea
              id="pay-note"
              rows={2}
              maxLength={500}
              disabled={recordPayment.isPending}
              {...form.register("note")}
            />
          </FormField>

          {formError ? (
            <FieldMessage invalid role="alert">
              {formError}
            </FieldMessage>
          ) : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={recordPayment.isPending}
              onClick={onClose}
            >
              Batal
            </Button>
            <Button
              type="submit"
              className="min-h-11"
              disabled={recordPayment.isPending}
            >
              {recordPayment.isPending ? "Menyimpan..." : "Simpan pembayaran"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ProjectionCalculator({
  debt,
  userId,
}: {
  debt: Debt;
  userId: string | null;
}) {
  const [inputs, setInputs] = React.useState({
    monthlyAllocationIdr: "",
    monthlyIncomeIdr: "",
    essentialsIdr: "",
    reserveIdr: "",
    mandatoryObligationsIdr: "",
  });
  const [applied, setApplied] = React.useState<typeof inputs | null>(null);
  const [errors, setErrors] = React.useState<
    Partial<Record<keyof typeof inputs, string>>
  >({});
  // Each debt card renders its own calculator, so the DOM ids must be unique
  // per debt to keep `<label for>` and screen-reader associations intact.
  const idPrefix = `proj-${debt.id}`;

  const normalized = React.useMemo(
    () => ({
      monthlyAllocationIdr:
        toIdrPayload(applied?.monthlyAllocationIdr ?? "", true) ?? undefined,
      monthlyIncomeIdr:
        toIdrPayload(applied?.monthlyIncomeIdr ?? "", true) ?? undefined,
      essentialsIdr: toIdrPayload(applied?.essentialsIdr ?? "", true) ?? undefined,
      reserveIdr: toIdrPayload(applied?.reserveIdr ?? "", true) ?? undefined,
      mandatoryObligationsIdr:
        toIdrPayload(applied?.mandatoryObligationsIdr ?? "", true) ?? undefined,
    }),
    [applied],
  );

  const projectionQuery = useDebtProjection(
    userId,
    debt.id,
    normalized,
    applied !== null,
  );

  const field = (
    id: keyof typeof inputs,
    label: string,
    placeholder: string,
  ) => (
    <FormField id={`${idPrefix}-${id}`} label={label} error={errors[id]}>
      <Input
        id={`${idPrefix}-${id}`}
        inputMode="numeric"
        placeholder={placeholder}
        aria-invalid={errors[id] ? true : undefined}
        aria-describedby={errors[id] ? `${idPrefix}-${id}-error` : undefined}
        value={inputs[id]}
        onChange={(event) => {
          const value = event.target.value;
          setInputs((current) => ({ ...current, [id]: value }));
          setErrors((current) => {
            if (!current[id]) return current;
            const next = { ...current };
            delete next[id];
            return next;
          });
        }}
      />
    </FormField>
  );

  function applyInputs() {
    const invalid = (
      Object.keys(inputs) as Array<keyof typeof inputs>
    ).filter(
      (key) =>
        inputs[key].trim() !== "" && toIdrPayload(inputs[key], true) === null,
    );
    if (invalid.length > 0) {
      setErrors((current) => {
        const next = { ...current };
        for (const key of invalid) {
          next[key] = "Gunakan angka bulat tanpa desimal atau koma.";
        }
        return next;
      });
      return;
    }
    setErrors({});
    setApplied(inputs);
  }

  return (
    <div className="flex flex-col gap-3.5 rounded-xl bg-background/80 p-4 ring-1 ring-border/60">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calculator className="h-4 w-4 text-primary" aria-hidden="true" />
          <h4 className="text-sm font-semibold text-foreground">
            Simulasi pelunasan
          </h4>
        </div>
        <span className="text-[11px] text-muted-foreground">
          Estimasi dan aktual dipisah
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {field("monthlyAllocationIdr", "Alokasi per bulan (Rp)", "750000")}
        {field("monthlyIncomeIdr", "Pendapatan bulanan (Rp)", "5000000")}
        {field("essentialsIdr", "Kebutuhan pokok (Rp)", "2500000")}
        {field("reserveIdr", "Cadangan (Rp)", "500000")}
        {field("mandatoryObligationsIdr", "Kewajiban lain (Rp)", "500000")}
      </div>

      <div>
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full rounded-xl sm:w-auto"
          onClick={applyInputs}
        >
          Hitung proyeksi
        </Button>
      </div>

      {projectionQuery.isFetching ? (
        <p className="text-sm text-muted-foreground">Menghitung proyeksi...</p>
      ) : projectionQuery.isError ? (
        <FieldMessage invalid role="alert">
          {financeErrorMessage(projectionQuery.error)}
        </FieldMessage>
      ) : projectionQuery.data ? (
        <ProjectionResult projection={projectionQuery.data} />
      ) : null}
    </div>
  );
}

function ProjectionResult({ projection }: { projection: DebtProjection }) {
  const showMonths =
    projection.projectionKind !== "INTEREST_NOT_PROJECTED" &&
    projection.estimatedMonths !== null;
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={projection.isEstimate ? "secondary" : "outline"}>
          {projection.isEstimate ? "Estimasi" : "Aktual"}
        </Badge>
        {projection.isDeficit ? (
          <Badge variant="destructive">Anggaran defisit</Badge>
        ) : null}
      </div>

      <p className="text-sm font-medium text-foreground">{projection.label}</p>

      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">Sisa pokok</dt>
          <dd className="tabular-nums-idr font-medium text-foreground">
            {formatIdr(projection.outstandingIdr)}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">Dana tersedia/bulan</dt>
          <dd className="tabular-nums-idr font-medium text-foreground">
            {formatIdr(projection.availableIdr)}
          </dd>
        </div>
        {showMonths ? (
          <div className="flex justify-between gap-2">
            <dt className="text-muted-foreground">Perkiraan bulan</dt>
            <dd className="tabular-nums-idr font-medium text-foreground">
              {projection.estimatedMonths} bulan
            </dd>
          </div>
        ) : null}
      </dl>

      <p className="text-xs text-muted-foreground">{projection.disclaimer}</p>

      {projection.isDeficit && projection.supportReferral ? (
        <Alert variant="destructive">
          <AlertTitle>Jangan tutup kekurangan dengan pinjaman baru</AlertTitle>
          <AlertDescription>{projection.supportReferral}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}

function DebtCard({
  debt,
  userId,
  localToday,
  onNotice,
}: {
  debt: Debt;
  userId: string | null;
  localToday: string;
  onNotice: (message: string) => void;
}) {
  const voidPayment = useVoidDebtPayment(userId);
  const [paying, setPaying] = React.useState(false);
  const [voidingPayment, setVoidingPayment] =
    React.useState<DebtPayment | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const activePayments = debt.payments.filter((payment) => !payment.voidedAt);
  const initial = BigInt(debt.initialAmountIdr);
  const outstanding = BigInt(debt.outstandingIdr);
  const paidAmount = initial > outstanding ? initial - outstanding : BigInt(0);
  const paidPercent =
    initial > BigInt(0)
      ? Math.min(100, Number((paidAmount * BigInt(100)) / initial))
      : 0;

  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-border/65 bg-card p-4 shadow-[0_14px_32px_-12px_rgba(24,71,53,0.14),0_4px_12px_-3px_rgba(24,71,53,0.06)] sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-base font-bold text-foreground">
              {debt.creditorAlias}
            </span>
            <Badge
              variant={debt.status === "PAID" ? "secondary" : "outline"}
              className="rounded-full text-[11px]"
            >
              {DEBT_STATUS_LABELS[debt.status]}
            </Badge>
          </div>
          <span className="text-xs text-muted-foreground">
            Awal {formatIdr(debt.initialAmountIdr)}
            {debt.dueOn ? ` · jatuh tempo ${formatDateId(debt.dueOn)}` : ""}
            {debt.interestBps ? ` · bunga ${debt.interestBps / 100}%` : ""}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-2 sm:flex-col sm:items-end sm:gap-0.5">
          <span className="text-xs text-muted-foreground">Sisa pokok</span>
          <span className="font-display tabular-nums-idr text-xl font-extrabold text-foreground">
            {formatIdr(debt.outstandingIdr)}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <div
          aria-hidden="true"
          className="h-2 w-full overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300"
            style={{ width: `${paidPercent}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Terbayar {paidPercent}%</span>
          <span className="tabular-nums-idr">
            {formatIdr(paidAmount.toString())} dari{" "}
            {formatIdr(debt.initialAmountIdr)}
          </span>
        </div>
      </div>

      {activePayments.length > 0 ? (
        <ul className="flex list-none flex-col divide-y divide-border/60 rounded-xl bg-background/75 px-3.5 py-1 ring-1 ring-border/55">
          {activePayments.map((payment) => (
            <li
              key={payment.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
            >
              <span className="tabular-nums-idr text-muted-foreground">
                {formatDateId(payment.paidOn)} · pokok{" "}
                {formatIdr(payment.principalIdr)}
                {payment.interestIdr !== "0"
                  ? ` · bunga ${formatIdr(payment.interestIdr)}`
                  : ""}
                {payment.feeIdr !== "0"
                  ? ` · biaya ${formatIdr(payment.feeIdr)}`
                  : ""}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="min-h-9 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-destructive"
                onClick={() => setVoidingPayment(payment)}
              >
                Batalkan
              </Button>
            </li>
          ))}
        </ul>
      ) : null}

      {error ? (
        <FieldMessage invalid role="alert">
          {error}
        </FieldMessage>
      ) : null}

      {debt.status === "ACTIVE" ? (
        <>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="min-h-11 w-full rounded-xl sm:w-auto"
              onClick={() => setPaying(true)}
            >
              <Wallet className="h-4 w-4" aria-hidden="true" />
              Catat pembayaran
            </Button>
          </div>
          <ProjectionCalculator debt={debt} userId={userId} />
        </>
      ) : null}

      {paying ? (
        <PaymentDialog
          debt={debt}
          userId={userId}
          localToday={localToday}
          onClose={() => setPaying(false)}
          onNotice={onNotice}
        />
      ) : null}

      {voidingPayment ? (
        <VoidReasonDialog
          key={voidingPayment.id}
          title="Batalkan pembayaran"
          description={`Pembayaran pokok ${formatIdr(
            voidingPayment.principalIdr,
          )} pada ${formatDateId(
            voidingPayment.paidOn,
          )}. Sisa pokok dikembalikan dan transaksi pengeluaran yang menyertainya ikut dibatalkan.`}
          confirmLabel="Batalkan pembayaran"
          pending={voidPayment.isPending}
          errorMessage={error}
          onClose={() => {
            setError(null);
            setVoidingPayment(null);
          }}
          onConfirm={(reason) => {
            setError(null);
            voidPayment.mutate(
              { debtId: debt.id, paymentId: voidingPayment.id, reason },
              {
                onSuccess: () => {
                  setVoidingPayment(null);
                  onNotice(
                    "Pembayaran dibatalkan dan sisa pokok dikembalikan. Transaksi pengeluaran ikut dibatalkan.",
                  );
                },
                onError: (mutationError) =>
                  setError(financeErrorMessage(mutationError)),
              },
            );
          }}
        />
      ) : null}
    </li>
  );
}

/**
 * Debt planner (`WBS 4.10`, `PRD FR-05.2`). Payments are recorded through the
 * debt endpoint so one payment maps to exactly one expense transaction and the
 * outstanding balance can never be reduced twice.
 */
export function DebtPanel({ userId, localToday, onNotice }: DebtPanelProps) {
  const debtsQuery = useFinanceDebts(userId, null, Boolean(userId));
  const debts = debtsQuery.data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <CreateDebtDialog userId={userId} onNotice={onNotice} />

      {debtsQuery.isLoading ? (
        <LoadingState label="Memuat daftar utang..." rows={3} />
      ) : debtsQuery.isError ? (
        <ErrorState
          title="Daftar utang gagal dimuat"
          description={financeErrorMessage(debtsQuery.error)}
          onRetry={() => void debtsQuery.refetch()}
        />
      ) : debts.length === 0 ? (
        <EmptyState
          title="Belum ada utang tercatat"
          description="Catat utang per alias kreditur agar sisa pokok dan rencana pelunasan bisa dipantau tanpa menambah pinjaman baru."
        />
      ) : (
        <ul className="flex list-none flex-col gap-4">
          {debts.map((debt) => (
            <DebtCard
              key={debt.id}
              debt={debt}
              userId={userId}
              localToday={localToday}
              onNotice={onNotice}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
