"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

/**
 * Confirmation form for email OTP links (issue #44).
 *
 * The GET callback forwards `token_hash` here instead of verifying it, so a
 * prefetch or link scanner cannot burn the single-use token. Only this explicit
 * submit issues the `POST /auth/callback` that consumes it.
 *
 * Native `method="post"` is deliberate: it needs no client JS to fire, and a
 * form submit is not prefetched the way a link is.
 *
 * `type=recovery` reaches this same page, so the copy and the recovery links
 * follow the flow: a password reset must not offer "resend verification email".
 */
export function ConfirmEmailForm() {
  const params = useSearchParams();
  const tokenHash = params.get("token_hash");
  const type = params.get("type");
  const next = params.get("next");
  const [submitting, setSubmitting] = React.useState(false);

  const isRecovery =
    type === "recovery" || (next?.startsWith("/atur-ulang-password") ?? false);

  if (!tokenHash || !type) {
    return (
      <div className="flex flex-col gap-4">
        <Alert variant="destructive">
          <AlertTitle>Tautan belum lengkap</AlertTitle>
          <AlertDescription>
            {isRecovery
              ? "Tautan atur ulang ini tidak memuat data yang dibutuhkan. Minta tautan baru, lalu buka dari email."
              : "Tautan konfirmasi ini tidak memuat data yang dibutuhkan. Buka kembali tautan asli dari email, atau kirim ulang tautan verifikasi."}
          </AlertDescription>
        </Alert>
        <div className="flex flex-col gap-2">
          {isRecovery ? (
            <Button asChild variant="outline" className="w-full">
              <Link href="/lupa-password">Minta tautan atur ulang baru</Link>
            </Button>
          ) : (
            <Button asChild variant="outline" className="w-full">
              <Link href="/verifikasi-email">Kirim ulang tautan verifikasi</Link>
            </Button>
          )}
          <Button asChild variant="ghost" className="w-full">
            <Link href="/login">Kembali ke masuk</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      method="post"
      action="/auth/callback"
      className="flex flex-col gap-4"
      onSubmit={() => setSubmitting(true)}
    >
      <input type="hidden" name="token_hash" value={tokenHash} />
      <input type="hidden" name="type" value={type} />
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <Button type="submit" className="w-full" disabled={submitting}>
        {isRecovery ? "Lanjut atur ulang kata sandi" : "Konfirmasi email sekarang"}
      </Button>
      <p className="text-sm text-muted-foreground">
        {isRecovery
          ? "Tombol ini memastikan hanya kamu yang membuka tautan atur ulang. Tautan email tidak akan terpakai sendiri oleh pratinjau di aplikasi email."
          : "Tombol ini memastikan hanya kamu yang menyelesaikan konfirmasi. Tautan email tidak akan terpakai sendiri oleh pratinjau di aplikasi email."}
      </p>
    </form>
  );
}
