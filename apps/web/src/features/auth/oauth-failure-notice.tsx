import { AlertTriangle, Info } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

/**
 * Shown on /login when a Google hop came back without a session: `batal` when
 * the person closed the consent screen, `gagal` for any other failure. Kept
 * separate from the email-link "verification expired" notice, which would be
 * misleading here (there was never a verification link).
 */
export function OAuthFailureNotice({ reason }: { reason: "batal" | "gagal" }) {
  const cancelled = reason === "batal";
  const Icon = cancelled ? Info : AlertTriangle;
  return (
    <Alert variant="muted">
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="flex flex-col gap-1">
          <AlertTitle>
            {cancelled ? "Masuk dengan Google dibatalkan" : "Masuk dengan Google gagal"}
          </AlertTitle>
          <AlertDescription>
            {cancelled
              ? "Kamu menutup layar Google sebelum selesai. Coba lagi atau masuk dengan email dan kata sandi."
              : "Google tidak menyelesaikan proses masuk. Coba lagi atau masuk dengan email dan kata sandi."}
          </AlertDescription>
        </div>
      </div>
    </Alert>
  );
}
