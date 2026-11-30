"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldMessage } from "@/components/ui/field-message";
import { FormField, describedBy } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { apiRequest, ApiClientError } from "@/lib/api/client";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { AUTH_UNAVAILABLE_MESSAGE, authErrorMessage } from "./auth-errors";
import { AuthErrorNotice } from "./auth-error-notice";
import { applyFieldErrors } from "./field-errors";
import { ConsentVersionSuffix } from "./consent-version-suffix";
import {
  CONSENT_VERSIONS,
  PASSWORD_MIN,
  registerSchema,
  type RegisterInput,
} from "./schema";

const CONSENT_LABEL_CLASS =
  "flex items-start gap-3 text-sm text-foreground";

const FIELDS = [
  "pseudonym",
  "email",
  "password",
  "passwordConfirm",
  "isAdult",
  "acceptTerms",
  "acceptPrivacy",
] as const;

export function RegisterForm() {
  const router = useRouter();
  const [formError, setFormError] = React.useState<string | null>(null);
  /**
   * Set when the Supabase account exists but `POST /me/bootstrap` failed.
   * The account is real, so we must offer a retry instead of a fake success:
   * signing up again would only return "already registered".
   */
  const [needsBootstrap, setNeedsBootstrap] = React.useState(false);
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      pseudonym: "",
      email: "",
      password: "",
      passwordConfirm: "",
      isAdult: false,
      acceptTerms: false,
      acceptPrivacy: false,
    },
  });

  async function bootstrap(
    values: RegisterInput,
    accessToken: string | null,
  ): Promise<boolean> {
    try {
      await apiRequest("/me/bootstrap", {
        method: "POST",
        accessToken: accessToken ?? undefined,
        body: {
          username: values.pseudonym,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          adultConsent: true,
        },
      });
      return true;
    } catch (error) {
      const applied =
        error instanceof ApiClientError
          ? applyFieldErrors(setError, error.fields, FIELDS)
          : 0;
      setFormError(
        applied > 0
          ? "Sebagian data ditolak server. Perbaiki yang ditandai lalu coba lagi."
          : authErrorMessage(error),
      );
      return false;
    }
  }

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    clearErrors();

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setFormError(AUTH_UNAVAILABLE_MESSAGE);
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: { data: { username: values.pseudonym } },
    });
    if (error) {
      const lower = error.message.toLowerCase();
      // "already registered" is the one case the user must be told about.
      setFormError(
        lower.includes("already registered")
          ? "Email ini sudah terdaftar. Coba masuk atau atur ulang kata sandi."
          : authErrorMessage(error),
      );
      return;
    }

    // A confirmation email is required before a session exists, so bootstrap
    // cannot run yet; the verify-email page explains the next step.
    if (!data.session) {
      router.replace(`/verifikasi-email?email=${encodeURIComponent(values.email)}`);
      return;
    }

    const ok = await bootstrap(values, data.session.access_token);
    if (!ok) {
      setNeedsBootstrap(true);
      return;
    }

    router.replace("/dashboard");
    router.refresh();
  });

  async function retryBootstrap(values: RegisterInput) {
    setFormError(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setFormError(AUTH_UNAVAILABLE_MESSAGE);
      return;
    }
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      router.replace("/login");
      return;
    }
    if (await bootstrap(values, data.session.access_token)) {
      router.replace("/dashboard");
      router.refresh();
    }
  }

  if (needsBootstrap) {
    return (
      <div className="flex flex-col gap-4">
        <AuthErrorNotice
          message={
            formError ??
            "Akun dibuat, tetapi profil belum selesai disimpan."
          }
        />
        <p className="text-sm text-muted-foreground">
          Akunmu sudah terbuat. Sisa satu langkah: simpan nama samaran dan
          persetujuan. Jangan daftar ulang.
        </p>
        <Button
          type="button"
          disabled={isSubmitting}
          onClick={() => void handleSubmit(retryBootstrap)()}
        >
          {isSubmitting ? "Menyimpan…" : "Selesaikan profil"}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <FormField
        id="pseudonym"
        label="Nama samaran"
        error={errors.pseudonym?.message}
        hint="Tampil di Ruang Cerita. Email tidak pernah ditampilkan."
      >
        <Input
          id="pseudonym"
          autoComplete="nickname"
          aria-invalid={errors.pseudonym ? true : undefined}
          aria-describedby={describedBy(
            "pseudonym-hint",
            errors.pseudonym ? "pseudonym-error" : undefined,
          )}
          {...register("pseudonym")}
        />
      </FormField>

      <FormField id="email" label="Email" error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={describedBy(
            errors.email ? "email-error" : undefined,
          )}
          {...register("email")}
        />
      </FormField>

      <FormField
        id="password"
        label="Kata sandi"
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
        label="Ulangi kata sandi"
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

      <div className="flex flex-col gap-3 border-t border-border pt-4">
        <label htmlFor="isAdult" className={CONSENT_LABEL_CLASS}>
          <Checkbox
            id="isAdult"
            aria-invalid={errors.isAdult ? true : undefined}
            aria-describedby={describedBy(
              errors.isAdult ? "isAdult-error" : undefined,
            )}
            {...register("isAdult")}
          />
          <span>Saya berusia 18 tahun ke atas.</span>
        </label>
        {errors.isAdult?.message ? (
          <FieldMessage id="isAdult-error" invalid role="alert">
            {errors.isAdult.message}
          </FieldMessage>
        ) : null}

        <label htmlFor="acceptTerms" className={CONSENT_LABEL_CLASS}>
          <Checkbox
            id="acceptTerms"
            aria-invalid={errors.acceptTerms ? true : undefined}
            aria-describedby={describedBy(
              errors.acceptTerms ? "acceptTerms-error" : undefined,
            )}
            {...register("acceptTerms")}
          />
          <span>
            Saya menyetujui Ketentuan Layanan
            <ConsentVersionSuffix version={CONSENT_VERSIONS.terms} />.
          </span>
        </label>
        {errors.acceptTerms?.message ? (
          <FieldMessage id="acceptTerms-error" invalid role="alert">
            {errors.acceptTerms.message}
          </FieldMessage>
        ) : null}

        <label htmlFor="acceptPrivacy" className={CONSENT_LABEL_CLASS}>
          <Checkbox
            id="acceptPrivacy"
            aria-invalid={errors.acceptPrivacy ? true : undefined}
            aria-describedby={describedBy(
              errors.acceptPrivacy ? "acceptPrivacy-error" : undefined,
            )}
            {...register("acceptPrivacy")}
          />
          <span>
            Saya menyetujui Kebijakan Privasi
            <ConsentVersionSuffix version={CONSENT_VERSIONS.privacy} />.
          </span>
        </label>
        {errors.acceptPrivacy?.message ? (
          <FieldMessage id="acceptPrivacy-error" invalid role="alert">
            {errors.acceptPrivacy.message}
          </FieldMessage>
        ) : null}
      </div>

      {formError ? <AuthErrorNotice message={formError} /> : null}

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Membuat akun…" : "Buat akun"}
      </Button>
    </form>
  );
}