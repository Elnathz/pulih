"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { FormField, describedBy } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { AuthBackendNotice } from "./auth-backend-notice";
import { loginSchema, type LoginInput } from "./schema";

export function LoginForm() {
  const [submitted, setSubmitted] = React.useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  // ponytail: no network call until Supabase Auth exists (WBS 1.8).
  const onSubmit = handleSubmit(() => {
    setSubmitted(true);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormField id="email" label="Email" error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          autoFocus
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={describedBy(
            errors.email ? "email-error" : undefined,
          )}
          {...register("email")}
        />
      </FormField>

      <FormField id="password" label="Kata sandi" error={errors.password?.message}>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={describedBy(
            errors.password ? "password-error" : undefined,
          )}
          {...register("password")}
        />
      </FormField>

      <Button type="submit" disabled={isSubmitting}>
        Masuk
      </Button>

      {submitted ? <AuthBackendNotice /> : null}
    </form>
  );
}