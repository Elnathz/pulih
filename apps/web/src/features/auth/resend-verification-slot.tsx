"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { AUTH_UNAVAILABLE_MESSAGE, authErrorMessage } from "./auth-errors";

/**
 * Lets the user request another confirmation link for the address passed in
 * `?email=`. Lives inside `<Suspense>` so `/verifikasi-email` stays static.
 */
export function ResendVerificationSlot() {
  const email = useSearchParams().get("email")?.trim() ?? "";
  const [status, setStatus] = React.useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = React.useState<string | null>(null);

  if (!email) return null;

  async function resend() {
    setError(null);
    setStatus("sending");
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError(AUTH_UNAVAILABLE_MESSAGE);
      setStatus("error");
      return;
    }
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email,
    });
    if (resendError) {
      setError(authErrorMessage(resendError, "register"));
      setStatus("error");
      return;
    }
    setStatus("sent");
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant="secondary"
        className="w-full"
        disabled={status === "sending"}
        onClick={() => void resend()}
      >
        {status === "sending" ? "Mengirim ulang…" : "Kirim ulang tautan verifikasi"}
      </Button>
      {status === "sent" ? (
        <p role="status" className="text-xs text-muted-foreground">
          Tautan verifikasi baru dikirim. Periksa kotak masuk dan folder spam.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
