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
import { GoogleAuthButton } from "./google-auth-button";
import {
  PASSWORD_MIN,
  registerSchema,
  type RegisterInput,
} from "./schema";

const CONSENT_LABEL_CLASS =
  "flex min-h-11 cursor-pointer items-center gap-3 text-sm text-foreground";

const FIELDS = [
  "pseudonym",
  "email",
  "password",
  "passwordConfirm",
  "isAdult",
] as const;

/** Account-free entry points offered to visitors under 18 (AGENTS 9). */
const UNDERAGE_LINKS = [
  { href: "/edukasi", label: "Edukasi Kenali Judol" },
  { href: "/jeda", label: "Jeda" },
  { href: "/skrining", label: "Refleksi anonim" },
  { href: "/bantuan", label: "Bantuan resmi" },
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
          ? applyFieldErrors(setError, error.fields, FIELDS, {
              username: "pseudonym",
            })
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
      options: {
        data: { username: values.pseudonym, adultConsent: true },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setFormError(authErrorMessage(error, "register"));
      return;
    }

    // A confirmation email is required before a session exists, so bootstrap
    // cannot run yet; navigate without putting the email in the URL (AGENTS 0.6).
    if (!data.session) {
      router.replace("/verifikasi-email");
      return;
    }

    const ok = await bootstrap(values, data.session.access_token);
    if (!ok) {
      setNeedsBootstrap(true);
      return;
    }

    router.replace("/onboarding");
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
      router.replace("/onboarding");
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
          Akunmu sudah terbuat. Sisa satu langkah: simpan username dan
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
        label="Username"
        error={errors.pseudonym?.message}
        hint="Tampil di Ruang Cerita. Email tidak pernah ditampilkan."
      >
        <Input
          id="pseudonym"
          autoComplete="nickname"
          className="rounded-xl"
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
          className="rounded-xl"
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
          className="rounded-xl"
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
          className="rounded-xl"
          aria-invalid={errors.passwordConfirm ? true : undefined}
          aria-describedby={describedBy(
            errors.passwordConfirm ? "passwordConfirm-error" : undefined,
          )}
          {...register("passwordConfirm")}
        />
      </FormField>

      <div className="flex flex-col gap-3 border-t border-border/75 pt-4">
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

        <p className="text-xs leading-relaxed text-muted-foreground">
          Ketentuan Layanan dan Kebijakan Privasi ditampilkan untuk disetujui
          setelah email diverifikasi.
        </p>
      </div>

      <div className="rounded-xl border border-border/75 bg-muted/35 p-4 text-sm text-muted-foreground">
        <p className="leading-relaxed">
          Belum berusia 18 tahun? Layanan edukasi, Jeda, refleksi anonim, dan
          bantuan resmi bisa dipakai tanpa membuat akun, tanpa menyimpan data
          pribadi.
        </p>
        <ul className="mt-3 grid grid-cols-2 gap-2 text-xs sm:flex sm:flex-wrap">
          {UNDERAGE_LINKS.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-full border border-border/80 bg-background px-3 py-1.5 text-center font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent/50 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-9 sm:w-auto"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </div>

      {formError ? <AuthErrorNotice message={formError} /> : null}

      <Button
        type="submit"
        disabled={isSubmitting}
        className="rounded-xl font-semibold"
      >
        {isSubmitting ? "Membuat akun…" : "Buat akun"}
      </Button>

      <GoogleAuthButton />
    </form>
  );
}