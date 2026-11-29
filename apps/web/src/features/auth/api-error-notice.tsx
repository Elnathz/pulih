import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

/** API error codes that the auth forms must explain without blaming the user. */
export type AuthApiErrorCode = 409 | 422 | 429 | 503;

const MESSAGES: Record<AuthApiErrorCode, { title: string; body: string }> = {
  409: {
    title: "Email atau nama samaran sudah dipakai",
    body: "Coba nama samaran lain, atau masuk kalau akun ini milikmu.",
  },
  422: {
    title: "Ada isian yang perlu diperbaiki",
    body: "Periksa kembali tanda yang ditandai di form, lalu kirim ulang.",
  },
  429: {
    title: "Terlalu banyak percobaan",
    body: "Tunggu beberapa menit sebelum mencoba lagi. Jeda tetap bisa dibuka tanpa masuk.",
  },
  503: {
    title: "Layanan sedang tidak tersedia",
    body: "Coba lagi beberapa saat lagi. Kalau kamu sedang butuh bantuan sekarang, buka Jeda.",
  },
};

interface ApiErrorNoticeProps {
  status: AuthApiErrorCode;
  requestId?: string;
}

/** Maps TDD 7.2 auth error statuses to calm Indonesian copy. */
export function ApiErrorNotice({ status, requestId }: ApiErrorNoticeProps) {
  const message = MESSAGES[status];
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