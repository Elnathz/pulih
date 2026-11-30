"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { FormField, describedBy } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { AUTH_UNAVAILABLE_MESSAGE, authErrorMessage } from "./auth-errors";
import { AuthErrorNotice } from "./auth-error-notice";
import { PASSWORD_MIN, newPasswordSchema, type NewPasswordInput } from "./schema";

export function ResetPasswordForm() {
  const router = useRouter();
  const [formError, setFormError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NewPasswordInput>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: "", passwordConfirm: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setFormError(AUTH_UNAVAILABLE_MESSAGE);
      return;
    }

    // Requires the recovery session Supabase sets from the emailed link.
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      setFormError(
        "Tautan atur ulang sudah tidak berlaku. Minta tautan baru dari halaman lupa kata sandi.",
      );
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: values.password,
    });
    if (error) {
      setFormError(authErrorMessage(error));
      return;
    }

    router.replace("/login");
    router.refresh();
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

      {formError ? <AuthErrorNotice message={formError} /> : null}

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Menyimpan…" : "Simpan kata sandi baru"}
      </Button>
    </form>
  );
}