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

const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  // Pinned so server and client render the same string (no hydration drift).
  timeZone: "Asia/Jakarta",
});

/** `4 Desember 2026, 14.05 WIB`, deterministic on server and client. */
export function formatDateTimeId(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return dateTimeFormatter.format(parsed);
}
