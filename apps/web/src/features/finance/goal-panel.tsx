"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Archive, Plus, Target } from "lucide-react";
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
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { formatDateId, formatIdr } from "@/lib/format";
import { toIdrPayload, type FinancialGoal, type GoalAllocation } from "./constants";
import {
  financeErrorMessage,
  useCreateGoal,
  useFinanceGoals,
  useRecordGoalAllocation,
  useUpdateGoal,
  useVoidGoalAllocation,
} from "./finance-api";
import {
  goalAllocationFormSchema,
  goalFormSchema,
  type GoalAllocationFormValues,
  type GoalFormValues,
} from "./schema";
import { VoidReasonDialog } from "./void-reason-dialog";

interface GoalPanelProps {
  userId: string | null;
  localToday: string;
  onNotice: (message: string) => void;
}

function CreateGoalDialog({
  userId,
  onNotice,
}: {
  userId: string | null;
  onNotice: (message: string) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const createGoal = useCreateGoal(userId);
  const [formError, setFormError] = React.useState<string | null>(null);

  const form = useForm<GoalFormValues>({
    resolver: zodResolver(goalFormSchema()),
    defaultValues: { name: "", targetInput: "" },
  });

  const submit = form.handleSubmit((values) => {
    setFormError(null);
    const targetIdr = toIdrPayload(values.targetInput, false);
    if (!targetIdr) {
      form.setError("targetInput", {
        message: "Target harus Rupiah bulat lebih dari nol.",
      });
      return;
    }
    createGoal.mutate(
      { name: values.name.trim(), targetIdr },
      {
        onSuccess: () => {
          setOpen(false);
          form.reset();
          onNotice("Tujuan dana dibuat. Alokasi dicatat terpisah dari pengeluaran.");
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
        Buat tujuan
      </Button>
      <DialogContent>
        <DialogTitle>Buat tujuan dana</DialogTitle>
        <DialogDescription>
          Tujuan adalah catatan rencana pribadi, bukan saldo bank atau tabungan
          otomatis.
        </DialogDescription>
        <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
          <FormField
            id="goal-name"
            label="Nama tujuan"
            error={form.formState.errors.name?.message}
          >
            <Input
              id="goal-name"
              maxLength={80}
              placeholder="Dana darurat"
              disabled={createGoal.isPending}
              aria-invalid={form.formState.errors.name ? true : undefined}
              {...form.register("name")}
            />
          </FormField>
          <FormField
            id="goal-target"
            label="Target (Rp)"
            error={form.formState.errors.targetInput?.message}
          >
            <Input
              id="goal-target"
              inputMode="numeric"
              placeholder="3000000"
              disabled={createGoal.isPending}
              aria-invalid={form.formState.errors.targetInput ? true : undefined}
              {...form.register("targetInput")}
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
              disabled={createGoal.isPending}
              onClick={() => setOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              className="min-h-11"
              disabled={createGoal.isPending}
            >
              {createGoal.isPending ? "Menyimpan..." : "Simpan tujuan"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AllocationDialog({
  goal,
  userId,
  localToday,
  onClose,
  onNotice,
}: {
  goal: FinancialGoal;
  userId: string | null;
  localToday: string;
  onClose: () => void;
  onNotice: (message: string) => void;
}) {
  const recordAllocation = useRecordGoalAllocation(userId);
  const [formError, setFormError] = React.useState<string | null>(null);
  const form = useForm<GoalAllocationFormValues>({
    resolver: zodResolver(goalAllocationFormSchema(localToday)),
    defaultValues: { amountInput: "", allocatedOn: localToday },
  });

  const submit = form.handleSubmit((values) => {
    setFormError(null);
    const amountIdr = toIdrPayload(values.amountInput, false);
    if (!amountIdr) {
      form.setError("amountInput", {
        message: "Alokasi harus Rupiah bulat lebih dari nol.",
      });
      return;
    }
    recordAllocation.mutate(
      { goalId: goal.id, payload: { amountIdr, allocatedOn: values.allocatedOn } },
      {
        onSuccess: () => {
          onClose();
          onNotice(
            "Alokasi tercatat. Ini rencana pribadi, bukan pengeluaran atau saldo bank.",
          );
        },
        onError: (error) => setFormError(financeErrorMessage(error)),
      },
    );
  });

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogTitle>Catat alokasi</DialogTitle>
        <DialogDescription>
          {goal.name} · target {formatIdr(goal.targetIdr)}.
        </DialogDescription>
        <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
          <FormField
            id="alloc-amount"
            label="Jumlah dialokasikan (Rp)"
            error={form.formState.errors.amountInput?.message}
          >
            <Input
              id="alloc-amount"
              inputMode="numeric"
              placeholder="500000"
              disabled={recordAllocation.isPending}
              aria-invalid={
                form.formState.errors.amountInput ? true : undefined
              }
              {...form.register("amountInput")}
            />
          </FormField>
          <FormField
            id="alloc-date"
            label="Tanggal"
            error={form.formState.errors.allocatedOn?.message}
          >
            <Input
              id="alloc-date"
              type="date"
              max={localToday}
              disabled={recordAllocation.isPending}
              aria-invalid={
                form.formState.errors.allocatedOn ? true : undefined
              }
              {...form.register("allocatedOn")}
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
              disabled={recordAllocation.isPending}
              onClick={onClose}
            >
              Batal
            </Button>
            <Button
              type="submit"
              className="min-h-11"
              disabled={recordAllocation.isPending}
            >
              {recordAllocation.isPending ? "Menyimpan..." : "Simpan alokasi"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function GoalCard({
  goal,
  userId,
  localToday,
  onNotice,
}: {
  goal: FinancialGoal;
  userId: string | null;
  localToday: string;
  onNotice: (message: string) => void;
}) {
  const [allocating, setAllocating] = React.useState(false);
  const voidAllocation = useVoidGoalAllocation(userId);
  const updateGoal = useUpdateGoal(userId);
  const [error, setError] = React.useState<string | null>(null);
  const [voidingAllocation, setVoidingAllocation] =
    React.useState<GoalAllocation | null>(null);

  const activeAllocations = goal.allocations.filter((item) => !item.voidedAt);

  return (
    <li className="flex flex-col justify-between gap-4 rounded-2xl border border-border/65 bg-card p-4 shadow-[0_14px_32px_-12px_rgba(24,71,53,0.14),0_4px_12px_-3px_rgba(24,71,53,0.06)] sm:p-5">
      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-base font-bold text-foreground">
                {goal.name}
              </span>
              {goal.status === "ARCHIVED" ? (
                <Badge variant="outline" className="rounded-full text-[11px]">
                  Diarsipkan
                </Badge>
              ) : null}
              {goal.isTargetReached ? (
                <Badge variant="secondary" className="rounded-full text-[11px]">
                  Target tercapai
                </Badge>
              ) : null}
            </div>
            <span className="tabular-nums-idr text-xs text-muted-foreground">
              {formatIdr(goal.allocatedTotalIdr)} dari{" "}
              {formatIdr(goal.targetIdr)} · sisa {formatIdr(goal.remainingIdr)}
            </span>
          </div>
          <span className="font-display tabular-nums-idr shrink-0 text-lg font-extrabold text-primary">
            {goal.displayPercent}%
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={goal.displayPercent}
            aria-label={`Progres ${goal.name}`}
            className="h-2.5 w-full overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-300"
              style={{ width: `${goal.displayPercent}%` }}
            />
          </div>
          {goal.rawPercent !== goal.displayPercent ? (
            <span className="tabular-nums-idr text-[11px] text-muted-foreground">
              Aktual {goal.rawPercent}% dari target
            </span>
          ) : null}
        </div>

        {activeAllocations.length > 0 ? (
          <ul className="flex list-none flex-col divide-y divide-border/60 rounded-xl bg-background/75 px-3.5 py-1 ring-1 ring-border/55">
            {activeAllocations.map((allocation) => (
              <li
                key={allocation.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
              >
                <span className="tabular-nums-idr text-muted-foreground">
                  {formatDateId(allocation.allocatedOn)} ·{" "}
                  {formatIdr(allocation.amountIdr)}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="min-h-9 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-destructive"
                  onClick={() => setVoidingAllocation(allocation)}
                >
                  Batalkan
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-[11px] text-muted-foreground">{goal.disclaimer}</p>

        {error ? (
          <FieldMessage invalid role="alert">
            {error}
          </FieldMessage>
        ) : null}

        {goal.status === "ACTIVE" ? (
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="min-h-11 flex-1 rounded-xl sm:flex-initial"
              onClick={() => setAllocating(true)}
            >
              <Target className="h-4 w-4" aria-hidden="true" />
              Catat alokasi
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="min-h-11 rounded-xl text-muted-foreground hover:text-foreground"
              disabled={updateGoal.isPending}
              onClick={() =>
                updateGoal.mutate(
                  { goalId: goal.id, payload: { status: "ARCHIVED" } },
                  {
                    onSuccess: () =>
                      onNotice(
                        "Tujuan diarsipkan. Riwayat alokasinya tetap tersimpan.",
                      ),
                    onError: (mutationError) =>
                      setError(financeErrorMessage(mutationError)),
                  },
                )
              }
            >
              <Archive className="h-4 w-4" aria-hidden="true" />
              Arsipkan
            </Button>
          </div>
        ) : null}
      </div>

      {allocating ? (
        <AllocationDialog
          goal={goal}
          userId={userId}
          localToday={localToday}
          onClose={() => setAllocating(false)}
          onNotice={onNotice}
        />
      ) : null}

      {voidingAllocation ? (
        <VoidReasonDialog
          key={voidingAllocation.id}
          title="Batalkan alokasi"
          description={`Alokasi ${formatIdr(
            voidingAllocation.amountIdr,
          )} pada ${formatDateId(
            voidingAllocation.allocatedOn,
          )}. Progres tujuan dikembalikan dan riwayatnya tetap tersimpan.`}
          confirmLabel="Batalkan alokasi"
          pending={voidAllocation.isPending}
          errorMessage={error}
          onClose={() => {
            setError(null);
            setVoidingAllocation(null);
          }}
          onConfirm={(reason) => {
            setError(null);
            voidAllocation.mutate(
              {
                goalId: goal.id,
                allocationId: voidingAllocation.id,
                reason,
              },
              {
                onSuccess: () => {
                  setVoidingAllocation(null);
                  onNotice("Alokasi dibatalkan dan progres dikembalikan.");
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
 * Goal allocation panel (`WBS 4.10`, `PRD FR-05.3`). Progress uses the backend
 * `displayPercent`, with `rawPercent` shown alongside so the number is never
 * read as a bank balance.
 */
export function GoalPanel({ userId, localToday, onNotice }: GoalPanelProps) {
  const goalsQuery = useFinanceGoals(userId, null, Boolean(userId));
  const goals = goalsQuery.data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <CreateGoalDialog userId={userId} onNotice={onNotice} />

      {goalsQuery.isLoading ? (
        <LoadingState label="Memuat tujuan dana..." rows={3} />
      ) : goalsQuery.isError ? (
        <ErrorState
          title="Daftar tujuan gagal dimuat"
          description={financeErrorMessage(goalsQuery.error)}
          onRetry={() => void goalsQuery.refetch()}
        />
      ) : goals.length === 0 ? (
        <EmptyState
          title="Belum ada tujuan dana"
          description="Buat tujuan seperti dana darurat atau biaya berobat, lalu catat alokasi aktualnya dari waktu ke waktu."
        />
      ) : (
        <ul className="grid list-none gap-4 lg:grid-cols-2">
          {goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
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
