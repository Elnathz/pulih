import { Info } from "lucide-react";

/**
 * Shown after a valid submit until the Supabase Auth wiring and
 * POST /me/bootstrap land in WBS 1.8. Keeps the UI honest: the form validates,
 * but no account is created (AGENTS 9).
 */
export function AuthBackendNotice() {
  return (
    <div
      role="status"
      className="flex items-start gap-2 rounded-md border border-border bg-muted/60 p-3 text-xs text-muted-foreground"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p>
        Data sudah lolos validasi, tetapi pengiriman ke server belum aktif.
        Menunggu backend auth (WBS 1.8): <code>Supabase Auth</code> dan{" "}
        <code>POST /me/bootstrap</code>.
      </p>
    </div>
  );
}