"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { FormField, describedBy } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { AUTH_UNAVAILABLE_MESSAGE, authErrorMessage } from "./auth-errors";
import { AuthErrorNotice } from "./auth-error-notice";
import { resendVerificationSchema, type ResendVerificationInput } from "./schema";

/**
 * Asks the user to re-enter their email to resend the confirmation link.
 * Deliberately avoids `?email=` in the query string so PII never lands in
 * browser history or access logs (AGENTS 0.6).
 */
export function ResendVerificationSlot() {
  const [sent, setSent] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResendVerificationInput>({
    resolver: zodResolver(resendVerificationSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    setSent(false);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setFormError(AUTH_UNAVAILABLE_MESSAGE);
      return;
    }

    const { error } = await supabase.auth.resend({
      type: "signup",
      email: values.email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      const lower = error.message.toLowerCase();
      // Surface actionable rate-limit/network failures, but collapse unknown
      // responses into the generic status line to avoid account enumeration.
      if (
        lower.includes("rate limit") ||
        lower.includes("too many") ||
        lower.includes("fetch") ||
        lower.includes("network")
      ) {
        setFormError(authErrorMessage(error, "register"));
        return;
      }
    }
    setSent(true);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
      <FormField
        id="resend-email"
        label="Email akun"
        error={errors.email?.message}
        hint="Masukkan kembali email yang dipakai saat mendaftar."
      >
        <Input
          id="resend-email"
          type="email"
          autoComplete="email"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={describedBy(
            "resend-email-hint",
            errors.email ? "resend-email-error" : undefined,
          )}
          {...register("email")}
        />
      </FormField>

      {formError ? <AuthErrorNotice message={formError} /> : null}

      <Button type="submit" variant="secondary" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "Mengirim ulang…" : "Kirim ulang tautan verifikasi"}
      </Button>

      {sent ? (
        <p role="status" className="text-xs text-muted-foreground">
          Kalau email itu terdaftar dan belum terverifikasi, tautan baru sudah
          dikirim. Periksa kotak masuk dan folder spam.
        </p>
      ) : null}
    </form>
  );
}
