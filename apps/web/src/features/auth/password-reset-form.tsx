"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { FormField, describedBy } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { AuthBackendNotice } from "./auth-backend-notice";
import {
  requestPasswordResetSchema,
  type RequestPasswordResetInput,
} from "./schema";

export function PasswordResetForm() {
  const [submitted, setSubmitted] = React.useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RequestPasswordResetInput>({
    resolver: zodResolver(requestPasswordResetSchema),
    defaultValues: { email: "" },
  });

  // ponytail: no network call until Supabase Auth reset exists (WBS 1.8).
  const onSubmit = handleSubmit(() => {
    setSubmitted(true);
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

      <Button type="submit" disabled={isSubmitting}>
        Kirim tautan atur ulang
      </Button>

      {submitted ? <AuthBackendNotice /> : null}
    </form>
  );
}