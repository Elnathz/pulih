"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { UserProfile } from "@pulih/contracts";
import { Button } from "@/components/ui/button";
import { FormField, describedBy } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { apiRequest } from "@/lib/api/client";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  resolveContinueTarget,
  resolveDefaultHomeForRoles,
} from "@/lib/supabase/redirect";
import { AUTH_UNAVAILABLE_MESSAGE, authErrorMessage } from "./auth-errors";
import { AuthErrorNotice } from "./auth-error-notice";
import { GoogleAuthButton } from "./google-auth-button";
import { loginSchema, type LoginInput } from "./schema";

export { resolveContinueTarget };

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [formError, setFormError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setFormError(AUTH_UNAVAILABLE_MESSAGE);
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });
    if (error) {
      // Generic text on purpose: never confirm whether the email exists.
      setFormError(authErrorMessage(error));
      return;
    }

    const explicitNext = searchParams.get("lanjut");
    let target = resolveContinueTarget(explicitNext);
    const useRoleDefaultHome = !explicitNext || target === "/dashboard";
    if (useRoleDefaultHome && data.session?.access_token) {
      try {
        const me = await apiRequest<UserProfile>("/me", {
          accessToken: data.session.access_token,
        });
        target = resolveDefaultHomeForRoles(me.data.roles);
      } catch {
        // Fall back to /dashboard if /me needs onboarding or is unavailable.
      }
    }

    // Server Components cannot see the new session cookie until a refresh.
    router.replace(target);
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormField id="email" label="Email" error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          className="rounded-xl"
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
          className="rounded-xl"
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={describedBy(
            errors.password ? "password-error" : undefined,
          )}
          {...register("password")}
        />
      </FormField>

      {formError ? <AuthErrorNotice message={formError} /> : null}

      <Button
        type="submit"
        disabled={isSubmitting}
        className="mt-1 rounded-xl font-semibold"
      >
        {isSubmitting ? "Memproses…" : "Masuk"}
      </Button>

      <GoogleAuthButton next={searchParams.get("lanjut")} />
    </form>
  );
}