import { AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

/** Shown on /login when a guard redirected here after token expiry (TDD 16). */
export function SessionExpiredNotice() {
  return (
    <Alert variant="muted">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="flex flex-col gap-1">
          <AlertTitle>Sesi berakhir</AlertTitle>
          <AlertDescription>
            Kamu sudah lama tidak aktif, jadi sesi ditutup. Masuk lagi untuk
            melanjutkan. Jeda tetap bisa dibuka tanpa masuk.
          </AlertDescription>
        </div>
      </div>
    </Alert>
  );
}