import { ApiClientError } from "./client";

const CLIENT_SENTINEL_REQUEST_IDS = new Set([
  "",
  "unknown",
  "client-network-error",
  "client-parse-error",
]);

export type ErrorUiTone = "destructive" | "neutral" | "warm";

export interface ErrorCopyContext {
  resourceKind?: "default" | "notification";
}

export interface ErrorUiCopy {
  variant: ErrorUiTone;
  eyebrow: string;
  title: string;
  description: string;
  canRetry: boolean;
  requestId?: string;
  showJedaShortcut: boolean;
  showHomeLink: boolean;
  isAuthExpired?: boolean;
}

/**
 * Strips client-generated sentinel values (`"client-network-error"`,
 * `"client-parse-error"`, `"unknown"`) so only real backend request IDs are
 * shown as support reference codes (`docs/design/error-and-not-found-states.md`).
 */
export function getDisplayRequestId(
  requestId?: string | null,
): string | undefined {
  const trimmed = requestId?.trim();
  if (!trimmed || CLIENT_SENTINEL_REQUEST_IDS.has(trimmed)) {
    return undefined;
  }
  return trimmed;
}

/**
 * Maps any thrown API or network error into calm, non-blaming Bahasa Indonesia
 * UI copy without raw HTTP status numbers, stack traces, or `error.message`.
 */
export function mapApiErrorToUiCopy(
  error: unknown,
  context: ErrorCopyContext = {},
): ErrorUiCopy {
  if (error instanceof ApiClientError) {
    const safeRequestId = getDisplayRequestId(error.requestId);

    if (error.code === "NETWORK_UNAVAILABLE") {
      return {
        variant: "warm",
        eyebrow: "Kendala koneksi",
        title: "Tidak dapat terhubung saat ini",
        description:
          "Sambungan ke layanan Pulih terputus. Periksa internet Anda lalu tekan Coba lagi. Jika sedang merasa terdesak, tarik napas perlahan 4 detik, tahan 4 detik, lalu embuskan 6 detik sambil menunggu koneksi kembali.",
        canRetry: true,
        requestId: undefined,
        showJedaShortcut: true,
        showHomeLink: false,
      };
    }

    if (
      error.code === "INVALID_RESPONSE" ||
      (error.status >= 300 && error.status < 400)
    ) {
      return {
        variant: "destructive",
        eyebrow: "Respons tidak sesuai",
        title: "Data halaman tidak dapat dibaca",
        description:
          "Tanggapan yang diterima tidak sesuai format yang diharapkan. Coba muat ulang halaman atau kembali ke beranda.",
        canRetry: true,
        requestId: safeRequestId,
        showJedaShortcut: false,
        showHomeLink: true,
      };
    }

    if (error.status === 401) {
      return {
        variant: "warm",
        eyebrow: "Sesi berakhir",
        title: "Sesi masuk sudah berakhir",
        description:
          "Demi menjaga keamanan akun, silakan masuk kembali untuk melanjutkan aktivitas Anda.",
        canRetry: false,
        requestId: undefined,
        showJedaShortcut: false,
        showHomeLink: false,
        isAuthExpired: true,
      };
    }

    if (error.status === 404 || error.status === 403) {
      if (context.resourceKind === "notification") {
        return {
          variant: "neutral",
          eyebrow: "Pemberitahuan tidak tersedia",
          title: "Pemberitahuan ini tidak tersedia",
          description:
            "Pemberitahuan yang dipilih sudah tidak ada atau tidak dapat diakses dari akun ini. Kembali ke daftar notifikasi untuk melihat pembaruan lain.",
          canRetry: false,
          requestId: undefined,
          showJedaShortcut: false,
          showHomeLink: false,
        };
      }
      return {
        variant: "neutral",
        eyebrow: "Data tidak tersedia",
        title: "Catatan ini tidak tersedia",
        description:
          "Data yang diminta tidak ditemukan atau tidak dapat diakses dari akun ini. Kembali ke halaman sebelumnya untuk melihat daftar yang aktif.",
        canRetry: false,
        requestId: undefined,
        showJedaShortcut: false,
        showHomeLink: false,
      };
    }

    if (error.status === 429) {
      const wait = error.retryAfterSeconds;
      const description =
        typeof wait === "number" && Number.isFinite(wait) && wait > 0
          ? `Permintaan dikirim terlalu cepat. Tunggu sekitar ${Math.ceil(wait)} detik, lalu tekan Coba lagi.`
          : "Permintaan dikirim terlalu cepat. Tunggu beberapa saat, lalu tekan Coba lagi.";
      return {
        variant: "warm",
        eyebrow: "Terlalu banyak permintaan",
        title: "Beri jeda sebentar sebelum mencoba lagi",
        description,
        canRetry: true,
        requestId: safeRequestId,
        showJedaShortcut: false,
        showHomeLink: false,
      };
    }

    if (error.status >= 500) {
      return {
        variant: "destructive",
        eyebrow: "Kendala pemuatan",
        title: "Bagian ini belum bisa dimuat",
        description:
          "Terjadi kendala saat mengambil data dari layanan Pulih. Silakan coba muat ulang beberapa saat lagi.",
        canRetry: true,
        requestId: safeRequestId,
        showJedaShortcut: false,
        showHomeLink: false,
      };
    }

    return {
      variant: "destructive",
      eyebrow: "Kendala pemuatan",
      title: "Permintaan belum bisa diproses",
      description:
        "Permintaan belum dapat diproses saat ini. Periksa kembali isian atau coba muat ulang sebentar lagi.",
      canRetry: error.status === 408,
      requestId: safeRequestId,
      showJedaShortcut: false,
      showHomeLink: false,
    };
  }

  return {
    variant: "destructive",
    eyebrow: "Kendala pemuatan",
    title: "Bagian ini belum bisa dimuat",
    description:
      "Terjadi kendala saat mengambil data dari layanan Pulih. Silakan coba muat ulang beberapa saat lagi.",
    canRetry: true,
    requestId: undefined,
    showJedaShortcut: false,
    showHomeLink: false,
  };
}

/** Single-string fallback replacement so callers never leak raw `error.message`. */
export function safeErrorMessage(
  error: unknown,
  context: ErrorCopyContext = {},
): string {
  return mapApiErrorToUiCopy(error, context).description;
}
