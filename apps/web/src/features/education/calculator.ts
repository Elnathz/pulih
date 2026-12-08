/**
 * F01 spending estimator (PRD FR-01.2): non-negative nominal times a
 * frequency of 0..31, projected monthly and yearly.
 *
 * Deliberately has no win probability, no slot simulation, and no gambling
 * link. Input is read as whole Rupiah only; bigint keeps the arithmetic exact
 * for large nominal values (AGENTS 7.4).
 */

export const MAX_FREQUENCY = 31;
export const MONTHS_PER_YEAR = 12;

export interface CalculatorInput {
  /** Raw digits from the amount field. */
  amountIdr: string;
  /** Raw value from the frequency field. */
  frequency: string;
}

export type CalculatorErrorField = "amountIdr" | "frequency";

export type CalculatorResult =
  | {
      ok: true;
      amountIdr: bigint;
      frequency: number;
      monthlyIdr: bigint;
      yearlyIdr: bigint;
    }
  | { ok: false; field: CalculatorErrorField; message: string };

const DIGITS = /^\d+$/;

export function calculateLoss(input: CalculatorInput): CalculatorResult {
  const amountText = input.amountIdr.trim();
  const frequencyText = input.frequency.trim();

  if (amountText === "") {
    return { ok: false, field: "amountIdr", message: "Isi nominal pengeluaran." };
  }
  if (!DIGITS.test(amountText)) {
    return {
      ok: false,
      field: "amountIdr",
      message: "Nominal harus bilangan bulat Rupiah tanpa tanda atau titik.",
    };
  }
  if (frequencyText === "") {
    return { ok: false, field: "frequency", message: "Isi frekuensi per bulan." };
  }
  if (!DIGITS.test(frequencyText)) {
    return { ok: false, field: "frequency", message: "Frekuensi harus bilangan bulat." };
  }

  const frequency = Number(frequencyText);
  if (frequency > MAX_FREQUENCY) {
    return {
      ok: false,
      field: "frequency",
      message: `Frekuensi paling banyak ${MAX_FREQUENCY} kali per bulan.`,
    };
  }

  const amountIdr = BigInt(amountText);
  const monthlyIdr = amountIdr * BigInt(frequency);

  return {
    ok: true,
    amountIdr,
    frequency,
    monthlyIdr,
    yearlyIdr: monthlyIdr * BigInt(MONTHS_PER_YEAR),
  };
}