import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

/** API error codes the auth forms must explain without blaming the user. */
export type AuthApiErrorCode = 409 | 422 | 429 | 503;

/**
 * A 409 means three different things depending on the call (D-016, D-018).
 * `generic` is the fallback when the caller cannot tell.
 */
export type AuthApiErrorContext = "generic" | "bootstrap" | "consent";

const MESSAGES: Record<
  AuthApiErrorCode,
  Record<AuthApiErrorContext, { title: string; body: string }>
> = {
  409: {
    bootstrap: {
      title: "Profil sudah dibuat dengan data berbeda",
      body: "Akunmu sudah punya nama samaran atau zona waktu lain. Buka pengaturan untuk mengubahnya.",
    },
    consent: {
      title: "Persetujuan sudah berubah di tempat lain",
      body: "Muat ulang halaman, lalu ulangi pilihanmu. Kalau kamu baru membuka tab lain, gunakan tab itu.",
    },
    generic: {
      title: "Ada data yang bentrok",
      body: "Muat ulang halaman lalu coba lagi.",
    },
  },
  422: {
    bootstrap: {
      title: "Ada isian yang perlu diperbaiki",
      body: "Periksa kembali tanda yang ditandai di form, lalu kirim ulang.",
    },
    consent: {
      title: "Versi dokumen belum cocok",
      body: "Dokumen yang kamu setujui berbeda dari versi yang berlaku. Muat ulang halaman agar versi terbaru tampil.",
    },
    generic: {
      title: "Ada isian yang perlu diperbaiki",
      body: "Periksa kembali tanda yang ditandai di form, lalu kirim ulang.",
    },
  },
  429: {
    bootstrap: {
      title: "Terlalu banyak percobaan",
      body: "Tunggu beberapa menit sebelum mencoba lagi. Jeda tetap bisa dibuka tanpa masuk.",
    },
    consent: {
      title: "Terlalu banyak percobaan",
      body: "Tunggu beberapa menit sebelum mencoba lagi. Jeda tetap bisa dibuka tanpa masuk.",
    },
    generic: {
      title: "Terlalu banyak percobaan",
      body: "Tunggu beberapa menit sebelum mencoba lagi. Jeda tetap bisa dibuka tanpa masuk.",
    },
  },
  503: {
    bootstrap: {
      title: "Layanan sedang tidak tersedia",
      body: "Coba lagi beberapa saat lagi. Kalau kamu sedang butuh bantuan sekarang, buka Jeda.",
    },
    consent: {
      title: "Pencatatan persetujuan belum siap",
      body: "Server belum punya versi dokumen yang disetujui. Persetujuan yang sudah ada tidak berubah. Buka Jeda kalau butuh bantuan sekarang.",
    },
    generic: {
      title: "Layanan sedang tidak tersedia",
      body: "Coba lagi beberapa saat lagi. Kalau kamu sedang butuh bantuan sekarang, buka Jeda.",
    },
  },
};

interface ApiErrorNoticeProps {
  status: AuthApiErrorCode;
  context?: AuthApiErrorContext;
  requestId?: string;
}

/** Maps TDD 7.2 auth error statuses to calm Indonesian copy. */
export function ApiErrorNotice({
  status,
  context = "generic",
  requestId,
}: ApiErrorNoticeProps) {
  const message = MESSAGES[status][context];
  return (
    <Alert variant="destructive">
      <AlertTitle>{message.title}</AlertTitle>
      <AlertDescription>
        {message.body}
        {requestId ? (
          <span className="mt-1 block text-xs">Kode rujukan: {requestId}</span>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}