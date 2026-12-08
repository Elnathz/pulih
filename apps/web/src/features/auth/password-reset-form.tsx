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
import {
  requestPasswordResetSchema,
  type RequestPasswordResetInput,
} from "./schema";

function isEnumerationLikeResetError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const code = "code" in error && typeof error.code === "string" ? error.code.toLowerCase() : "";
  const message =
    "message" in error && typeof error.message === "string" ? error.message.toLowerCase() : "";
  return (
    code === "user_not_found" ||
    message.includes("user not found") ||
    message.includes("email not found")
  );
}

export function PasswordResetForm() {
  const [sent, setSent] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RequestPasswordResetInput>({
    resolver: zodResolver(requestPasswordResetSchema),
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

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/atur-ulang-password`,
      });
      // Never report account non-existence: an "email not found" error would
      // turn this form into an account-enumeration oracle. Only surface clear
      // infrastructure/rate-limit/service errors so failures do not look sent.
      if (error && !isEnumerationLikeResetError(error)) {
        setFormError(authErrorMessage(error, "reset"));
        return;
      }
      setSent(true);
    } catch (error) {
      setFormError(authErrorMessage(error, "reset"));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormField
        id="email"
        label="Email akun"
        error={errors.email?.message}
        hint="Tautan atur ulang dikirim ke email ini."
      >
        <Input
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={describedBy(
            "email-hint",
            errors.email ? "email-error" : undefined,
          )}
          {...register("email")}
        />
      </FormField>

      {formError ? <AuthErrorNotice message={formError} /> : null}

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Mengirim…" : "Kirim tautan atur ulang"}
      </Button>

      {sent ? (
        <p role="status" className="text-sm text-muted-foreground">
          Kalau email itu terdaftar, tautan atur ulang sudah dikirim. Periksa
          kotak masuk dan folder spam.
        </p>
      ) : null}
    </form>
  );
}