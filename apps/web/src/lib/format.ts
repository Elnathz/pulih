const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/**
 * Format an integer IDR string or bigint into Indonesian Rupiah display.
 * Accepts string/bigint per TDD 6.1 and AGENTS 7.4 to avoid float money math.
 */
export function formatIdr(amountIdr: string | bigint): string {
  const normalized =
    typeof amountIdr === "bigint" ? amountIdr : BigInt(amountIdr.trim());
  return idrFormatter.format(normalized);
}

/**
 * Format an ISO YYYY-MM-DD or RFC3339 date string for Indonesian display.
 */
export function formatDateId(dateInput: string): string {
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(dateInput)
    ? new Date(`${dateInput}T00:00:00`)
    : new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) {
    return dateInput;
  }
  return dateFormatter.format(parsed);
}
