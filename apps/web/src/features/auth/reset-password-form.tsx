"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { FormField, describedBy } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { AuthBackendNotice } from "./auth-backend-notice";
import { PASSWORD_MIN, newPasswordSchema, type NewPasswordInput } from "./schema";

export function ResetPasswordForm() {
  const [submitted, setSubmitted] = React.useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NewPasswordInput>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: "", passwordConfirm: "" },
  });

  // ponytail: no network call until Supabase Auth updateUser exists (WBS 1.8).
  const onSubmit = handleSubmit(() => {
    setSubmitted(true);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormField
        id="password"
        label="Kata sandi baru"
        error={errors.password?.message}
        hint={`Minimal ${PASSWORD_MIN} karakter.`}
      >
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={describedBy(
            "password-hint",
            errors.password ? "password-error" : undefined,
          )}
          {...register("password")}
        />
      </FormField>

      <FormField
        id="passwordConfirm"
        label="Ulangi kata sandi baru"
        error={errors.passwordConfirm?.message}
      >
        <Input
          id="passwordConfirm"
          type="password"
          autoComplete="new-password"
          aria-invalid={errors.passwordConfirm ? true : undefined}
          aria-describedby={describedBy(
            errors.passwordConfirm ? "passwordConfirm-error" : undefined,
          )}
          {...register("passwordConfirm")}
        />
      </FormField>

      <Button type="submit" disabled={isSubmitting}>
        Simpan kata sandi baru
      </Button>

      {submitted ? <AuthBackendNotice /> : null}
    </form>
  );
}