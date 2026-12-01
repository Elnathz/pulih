"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { FormField, describedBy } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { AUTH_UNAVAILABLE_MESSAGE } from "./auth-errors";
import { AuthErrorNotice } from "./auth-error-notice";
import {
  requestPasswordResetSchema,
  type RequestPasswordResetInput,
} from "./schema";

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
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setFormError(AUTH_UNAVAILABLE_MESSAGE);
      return;
    }

    // Never report the outcome: an "email not found" error would turn this
    // form into an account-enumeration oracle.
    await supabase.auth.resetPasswordForEmail(values.email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/atur-ulang-password`,
    });
    setSent(true);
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