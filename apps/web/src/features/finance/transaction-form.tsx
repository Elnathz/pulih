"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldMessage } from "@/components/ui/field-message";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  DIRECTION_LABELS,
  toIdrPayload,
  type TransactionDirection,
} from "./constants";
import {
  financeErrorMessage,
  useCreateTransaction,
  useFinanceCategories,
  useVoidTransaction,
} from "./finance-api";
import {
  transactionFormSchema,
  type TransactionFormValues,
} from "./schema";

export interface ReplaceTarget {
  id: string;
  direction: TransactionDirection;
  categoryId: string;
  amountIdr: string;
  occurredOn: string;
  note: string | null;
}

interface TransactionFormProps {
  userId: string | null;
  localToday: string;
  /** When set, submit voids `replaceOf.id` and records the edited values. */
  replaceOf?: ReplaceTarget | null;
  onSubmitted: (message: string) => void;
  onCancel?: () => void;
}

/**
 * Create or correct a transaction (`WBS 4.10`, `PRD FR-05.1`). Correction uses
 * `POST /transactions/:id/void` with a `replacement`, so totals never
 * double-count (AGENTS 7.5); the idempotency key is held by the API hook.
 */
export function TransactionForm({
  userId,
  localToday,
  replaceOf = null,
  onSubmitted,
  onCancel,
}: TransactionFormProps) {
  const createTransaction = useCreateTransaction(userId);
  const voidTransaction = useVoidTransaction(userId);
  const [formError, setFormError] = React.useState<string | null>(null);

  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionFormSchema(localToday)),
    defaultValues: {
      direction: replaceOf?.direction ?? "EXPENSE",
      categoryId: replaceOf?.categoryId ?? "",
      amountInput: replaceOf?.amountIdr ?? "",
      occurredOn: replaceOf?.occurredOn ?? localToday,
      note: replaceOf?.note ?? "",
    },
  });

  const direction = useWatch({ control: form.control, name: "direction" });
  const noteValue = useWatch({ control: form.control, name: "note" });
  const categoriesQuery = useFinanceCategories(userId, direction, true);
  const pending = createTransaction.isPending || voidTransaction.isPending;

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    const amountIdr = toIdrPayload(values.amountInput, false);
    if (!amountIdr) {
      form.setError("amountInput", {
        message: "Nominal Rupiah bulat harus lebih dari nol.",
      });
      return;
    }
    const note = values.note.trim();
    const payload = {
      categoryId: values.categoryId,
      direction: values.direction,
      amountIdr,
      occurredOn: values.occurredOn,
      ...(note.length > 0 ? { note } : {}),
    };

    if (replaceOf) {
      voidTransaction.mutate(
        { id: replaceOf.id, reason: "Koreksi transaksi", replacement: payload },
        {
          onSuccess: () =>
            onSubmitted(
              "Transaksi lama dibatalkan dan penggantinya tercatat tanpa menambah total ganda.",
            ),
          onError: (error) => setFormError(financeErrorMessage(error)),
        },
      );
      return;
    }

    createTransaction.mutate(payload, {
      onSuccess: () => {
        form.reset({
          direction: values.direction,
          categoryId: values.categoryId,
          amountInput: "",
          occurredOn: localToday,
          note: "",
        });
        onSubmitted("Transaksi tercatat pada buku catatanmu.");
      },
      onError: (error) => setFormError(financeErrorMessage(error)),
    });
  });

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="tx-direction" label="Jenis">
          <Select
            id="tx-direction"
            value={direction}
            disabled={pending}
            onChange={(event) => {
              form.setValue(
                "direction",
                event.target.value as TransactionDirection,
              );
              form.setValue("categoryId", "");
            }}
          >
            <option value="EXPENSE">Pengeluaran</option>
            <option value="INCOME">Pemasukan</option>
          </Select>
        </FormField>

        <FormField
          id="tx-category"
          label="Kategori"
          error={form.formState.errors.categoryId?.message}
        >
          <Select
            id="tx-category"
            disabled={pending || categoriesQuery.isLoading}
            aria-invalid={form.formState.errors.categoryId ? true : undefined}
            {...form.register("categoryId")}
          >
            <option value="">
              {categoriesQuery.isLoading ? "Memuat kategori..." : "Pilih kategori"}
            </option>
            {(categoriesQuery.data ?? []).map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
                {category.isGamblingRelated ? " (privat)" : ""}
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="tx-amount"
          label={`Nominal (${DIRECTION_LABELS[direction]})`}
          hint="Angka Rupiah bulat, contoh 250000."
          error={form.formState.errors.amountInput?.message}
        >
          <Input
            id="tx-amount"
            inputMode="numeric"
            autoComplete="off"
            placeholder="250000"
            disabled={pending}
            aria-invalid={form.formState.errors.amountInput ? true : undefined}
            {...form.register("amountInput")}
          />
        </FormField>

        <FormField
          id="tx-date"
          label="Tanggal"
          error={form.formState.errors.occurredOn?.message}
        >
          <Input
            id="tx-date"
            type="date"
            max={localToday}
            disabled={pending}
            aria-invalid={form.formState.errors.occurredOn ? true : undefined}
            {...form.register("occurredOn")}
          />
        </FormField>
      </div>

      <FormField
        id="tx-note"
        label="Catatan (opsional)"
        hint={`${noteValue.length}/500 karakter. Dienkripsi dan hanya terlihat olehmu.`}
        error={form.formState.errors.note?.message}
      >
        <Textarea
          id="tx-note"
          rows={2}
          maxLength={500}
          disabled={pending}
          {...form.register("note")}
        />
      </FormField>

      {formError ? (
        <FieldMessage invalid role="alert">
          {formError}
        </FieldMessage>
      ) : null}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel ? (
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={pending}
            onClick={onCancel}
          >
            Batal
          </Button>
        ) : null}
        <Button
          type="submit"
          className="min-h-11 w-fit"
          disabled={pending}
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          {pending
            ? "Menyimpan..."
            : replaceOf
              ? "Simpan koreksi"
              : "Catat transaksi"}
        </Button>
      </div>
    </form>
  );
}
