"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldMessage } from "@/components/ui/field-message";
import { FormField, describedBy } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { AuthBackendNotice } from "./auth-backend-notice";
import { ConsentVersionSuffix } from "./consent-version-suffix";
import {
  CONSENT_VERSIONS,
  PASSWORD_MIN,
  registerSchema,
  type RegisterInput,
} from "./schema";

const CONSENT_LABEL_CLASS =
  "flex items-start gap-3 text-sm text-foreground";

export function RegisterForm() {
  const [submitted, setSubmitted] = React.useState(false);
  const {
    register,
    handleSubmit,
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

  // ponytail: no network call until Supabase Auth + POST /me/bootstrap (WBS 1.8).
  const onSubmit = handleSubmit(() => {
    setSubmitted(true);
  });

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

      <Button type="submit" disabled={isSubmitting}>
        Buat akun
      </Button>

      {submitted ? <AuthBackendNotice /> : null}
    </form>
  );
}