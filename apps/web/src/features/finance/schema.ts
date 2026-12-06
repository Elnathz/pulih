import { z } from "zod";
import {
  isNonNegativeIdrInput,
  isPositiveIdrInput,
  isValidIsoDate,
} from "./constants";

/**
 * Client-side finance form validation (PRD F05). Convenience only: the backend
 * stays the source of truth for ownership, balances, and money math (AGENTS 0.5).
 * Amounts are validated as positive/non-negative integer IDR strings; floats are
 * never accepted (AGENTS 7.4).
 */

const positiveIdr = z
  .string()
  .trim()
  .refine(isPositiveIdrInput, {
    error: "Masukkan nominal Rupiah bulat lebih dari nol, tanpa titik atau koma.",
  });

const nonNegativeIdr = z
  .string()
  .trim()
  .refine((value) => value === "" || isNonNegativeIdrInput(value), {
    error: "Masukkan angka Rupiah bulat tanpa minus.",
  });

function isoDate(today: string) {
  return z
    .string()
    .trim()
    .refine((value) => isValidIsoDate(value) && value <= today, {
      error: "Pilih tanggal yang valid dan tidak di masa depan.",
    });
}

export function transactionFormSchema(today: string) {
  return z.object({
    direction: z.enum(["INCOME", "EXPENSE"]),
    categoryId: z.string().trim().min(1, { error: "Pilih kategori." }),
    amountInput: positiveIdr,
    occurredOn: isoDate(today),
    note: z
      .string()
      .trim()
      .max(500, { error: "Catatan maksimal 500 karakter." }),
  });
}
export type TransactionFormValues = z.infer<
  ReturnType<typeof transactionFormSchema>
>;

export function voidTransactionSchema() {
  return z.object({
    reason: z
      .string()
      .trim()
      .min(3, { error: "Tulis alasan minimal 3 karakter." })
      .max(250, { error: "Alasan maksimal 250 karakter." }),
  });
}
export type VoidTransactionValues = z.infer<
  ReturnType<typeof voidTransactionSchema>
>;

export function debtFormSchema() {
  return z.object({
    creditorAlias: z
      .string()
      .trim()
      .min(2, { error: "Alias kreditur minimal 2 karakter." })
      .max(80, { error: "Alias kreditur maksimal 80 karakter." }),
    initialAmountInput: positiveIdr,
    interestBpsInput: z
      .string()
      .trim()
      .refine(
        (value) =>
          value === "" ||
          (/^\d{1,6}$/.test(value) && Number(value) <= 100_000),
        { error: "Bunga dasar poin 0 sampai 100000, atau kosongkan." },
      ),
    feesInput: nonNegativeIdr,
    dueOn: z
      .string()
      .trim()
      .refine((value) => value === "" || isValidIsoDate(value), {
        error: "Pilih tanggal jatuh tempo yang valid, atau kosongkan.",
      }),
  });
}
export type DebtFormValues = z.infer<ReturnType<typeof debtFormSchema>>;

export function debtPaymentFormSchema(today: string) {
  return z.object({
    principalInput: positiveIdr,
    interestInput: nonNegativeIdr,
    feeInput: nonNegativeIdr,
    paidOn: isoDate(today),
    note: z
      .string()
      .trim()
      .max(500, { error: "Catatan maksimal 500 karakter." }),
  });
}
export type DebtPaymentFormValues = z.infer<
  ReturnType<typeof debtPaymentFormSchema>
>;

export function goalFormSchema() {
  return z.object({
    name: z
      .string()
      .trim()
      .min(2, { error: "Nama tujuan minimal 2 karakter." })
      .max(80, { error: "Nama tujuan maksimal 80 karakter." }),
    targetInput: positiveIdr,
  });
}
export type GoalFormValues = z.infer<ReturnType<typeof goalFormSchema>>;

export function goalAllocationFormSchema(today: string) {
  return z.object({
    amountInput: positiveIdr,
    allocatedOn: isoDate(today),
  });
}
export type GoalAllocationFormValues = z.infer<
  ReturnType<typeof goalAllocationFormSchema>
>;
