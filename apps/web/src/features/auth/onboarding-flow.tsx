"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ConsentPurpose, ConsentRecord, UserProfile } from "@pulih/contracts";
import { LoadingState } from "@/components/shared/loading-state";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldMessage } from "@/components/ui/field-message";
import { FormField, describedBy } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { apiRequest, ApiClientError } from "@/lib/api/client";
import { clearPrivateQueryCache, queryKeys } from "@/lib/api/query-keys";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  resolveContinueTarget,
  resolveDefaultHomeForRoles,
} from "@/lib/supabase/redirect";
import { ApiErrorNotice, type AuthApiErrorCode } from "./api-error-notice";
import { AuthErrorNotice } from "./auth-error-notice";
import { authErrorMessage, isProfileSetupRequiredError } from "./auth-errors";
import {
  useActiveConsents,
  useConsentMutation,
  useRequiredConsentDocuments,
  type ConsentDocument,
} from "./consent-api";
import { applyFieldErrors } from "./field-errors";
import { useProfile } from "./profile-form";
import {
  bootstrapProfileSchema,
  CONSENT_PURPOSES,
  type BootstrapProfileInput,
} from "./schema";
import { useSession } from "./use-session";

const BOOTSTRAP_FIELDS = ["pseudonym", "timezone", "adultConsent"] as const;

function defaultTimezone(): string {
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone;
    // The zone field is a hidden input, so a value the schema rejects would
    // strand the user with no way to fix it on this screen. Accept only what
    // the schema accepts, otherwise fall back to Asia/Jakarta.
    if (bootstrapProfileSchema.shape.timezone.safeParse(resolved).success) {
      return resolved;
    }
  } catch {
    // Fall back to Asia/Jakarta when browser Intl API is unavailable.
  }
  return "Asia/Jakarta";
}

async function getAccessToken(): Promise<string | undefined> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return undefined;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? undefined;
}

export function findMissingRequiredDocuments(
  documents: ConsentDocument[],
  records: ConsentRecord[],
): ConsentDocument[] {
  const activeByPurpose = new Map<ConsentPurpose, ConsentRecord>();
  for (const record of records) {
    if (record.revokedAt === null) {
      activeByPurpose.set(record.purpose, record);
    }
  }
  return documents.filter((doc) => {
    const active = activeByPurpose.get(doc.purpose);
    return !active || active.version !== doc.version;
  });
}

function OnboardingSignOutButton() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [busy, setBusy] = React.useState(false);

  async function handleSignOut() {
    setBusy(true);
    try {
      const supabase = getSupabaseBrowserClient();
      if (supabase) await supabase.auth.signOut();
      clearPrivateQueryCache(queryClient);
      router.replace("/login");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={busy}
      onClick={() => void handleSignOut()}
    >
      {busy ? "Keluar…" : "Keluar dari akun ini"}
    </Button>
  );
}

function BootstrapProfileStep({
  userId,
  suggestedPseudonym,
  autoBootstrap,
}: {
  userId: string;
  suggestedPseudonym: string | null;
  /**
   * True only when `/register` already collected both the username and the 18+
   * confirmation, so the step submits itself instead of asking the same two
   * questions again. False on the Google OAuth path, where `user_metadata` has
   * neither value.
   */
  autoBootstrap: boolean;
}) {
  const queryClient = useQueryClient();
  const [apiError, setApiError] = React.useState<{
    status: AuthApiErrorCode;
    requestId?: string;
  } | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);

  const detectedTimezone = React.useMemo(() => defaultTimezone(), []);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BootstrapProfileInput>({
    resolver: zodResolver(bootstrapProfileSchema),
    defaultValues: {
      pseudonym: suggestedPseudonym ?? "",
      timezone: detectedTimezone,
      adultConsent: false,
    },
  });

  const mutation = useMutation({
    mutationFn: async (values: BootstrapProfileInput) => {
      const response = await apiRequest<UserProfile>("/me/bootstrap", {
        method: "POST",
        accessToken: await getAccessToken(),
        body: {
          username: values.pseudonym,
          timezone: values.timezone,
          adultConsent: true,
        },
      });
      return response.data;
    },
    onSuccess: async (data) => {
      queryClient.setQueryData(queryKeys.me(userId), data);
      await queryClient.invalidateQueries({ queryKey: queryKeys.me(userId) });
    },
  });

  // Runs once at most: a taken username or a flaky request must hand over to
  // the human in the form below, never loop. The ref guard is what makes the
  // effect idempotent, since a new `mutation` object re-runs it mid-flight.
  const attempted = React.useRef(false);
  const [autoRunning, setAutoRunning] = React.useState(autoBootstrap);

  const attemptAutoBootstrap = React.useCallback(async () => {
    try {
      await mutation.mutateAsync({
        pseudonym: suggestedPseudonym ?? "",
        timezone: detectedTimezone,
        adultConsent: true,
      });
    } catch (error) {
      if (error instanceof ApiClientError) {
        const applied = applyFieldErrors(
          setError,
          error.fields,
          BOOTSTRAP_FIELDS,
          { username: "pseudonym" },
        );
        if ([409, 422, 429, 503].includes(error.status)) {
          if (error.status === 409) {
            await queryClient.invalidateQueries({ queryKey: queryKeys.me(userId) });
          }
          if (applied === 0) {
            setApiError({
              status: error.status as AuthApiErrorCode,
              requestId: error.requestId,
            });
          }
        }
      }
    } finally {
      setAutoRunning(false);
    }
  }, [
    mutation,
    setError,
    suggestedPseudonym,
    detectedTimezone,
    queryClient,
    userId,
  ]);

  React.useEffect(() => {
    if (!autoBootstrap || attempted.current) return;
    attempted.current = true;
    void attemptAutoBootstrap();
  }, [autoBootstrap, attemptAutoBootstrap]);

  const onSubmit = handleSubmit(async (values) => {
    setApiError(null);
    setFormError(null);
    try {
      await mutation.mutateAsync(values);
    } catch (error) {
      if (error instanceof ApiClientError) {
        const applied = applyFieldErrors(
          setError,
          error.fields,
          BOOTSTRAP_FIELDS,
          { username: "pseudonym" },
        );
        if (applied > 0) {
          setFormError(
            "Sebagian data ditolak server. Perbaiki yang ditandai lalu coba lagi.",
          );
          return;
        }
        if ([409, 422, 429, 503].includes(error.status)) {
          if (error.status === 409) {
            await queryClient.invalidateQueries({ queryKey: queryKeys.me(userId) });
          }
          setApiError({
            status: error.status as AuthApiErrorCode,
            requestId: error.requestId,
          });
          return;
        }
      }
      setFormError(authErrorMessage(error));
    }
  });

  if (autoRunning) {
    // Avoid a flash of the form the user would only see for one round trip.
    return <LoadingState label="Menyiapkan profil…" />;
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <p className="text-xs font-semibold text-primary">
          Langkah 1 dari 2 · Profil akun
        </p>
        <p className="text-sm text-muted-foreground">
          Tentukan username dan zona waktumu untuk mulai memakai ruang pemulihan.
        </p>
      </div>

      <FormField
        id="onboarding-pseudonym"
        label="Username"
        error={errors.pseudonym?.message}
        hint="Tampil di Ruang Cerita dan komentar. Email tidak pernah ditampilkan."
      >
        <Input
          id="onboarding-pseudonym"
          autoComplete="nickname"
          aria-invalid={errors.pseudonym ? true : undefined}
          aria-describedby={describedBy(
            "onboarding-pseudonym-hint",
            errors.pseudonym ? "onboarding-pseudonym-error" : undefined,
          )}
          {...register("pseudonym")}
        />
      </FormField>

      <div className="flex flex-col gap-1.5">
        <p className="text-sm font-medium text-foreground">Zona waktu</p>
        <p className="text-sm text-muted-foreground">
          Terdeteksi otomatis:{" "}
          <span className="text-foreground">{detectedTimezone}</span>. Dipakai
          untuk menentukan awal hari pada check-in Nyala. Bisa diubah di halaman
          Pengaturan setelah profil tersimpan.
        </p>
        {/* Read-only here: the value comes from the browser and is editable later
            in /pengaturan, so a tiny dropdown would only add friction. */}
        <input type="hidden" {...register("timezone")} />
        {errors.timezone?.message ? (
          <FieldMessage id="onboarding-timezone-error" invalid role="alert">
            {errors.timezone.message}
          </FieldMessage>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <label
          htmlFor="onboarding-adult"
          className="flex items-start gap-3 text-sm text-foreground"
        >
          <Checkbox
            id="onboarding-adult"
            aria-invalid={errors.adultConsent ? true : undefined}
            aria-describedby={describedBy(
              errors.adultConsent ? "onboarding-adult-error" : undefined,
            )}
            {...register("adultConsent")}
          />
          <span>Saya berusia 18 tahun ke atas.</span>
        </label>
        {errors.adultConsent?.message ? (
          <FieldMessage id="onboarding-adult-error" invalid role="alert">
            {errors.adultConsent.message}
          </FieldMessage>
        ) : null}
      </div>

      {apiError ? (
        <ApiErrorNotice
          status={apiError.status}
          context="bootstrap"
          requestId={apiError.requestId}
        />
      ) : null}
      {formError ? <AuthErrorNotice message={formError} /> : null}

      <Button type="submit" disabled={isSubmitting || mutation.isPending}>
        {isSubmitting || mutation.isPending ? "Menyimpan profil…" : "Simpan profil dan lanjutkan"}
      </Button>
    </form>
  );
}

interface PendingGrantMeta {
  consentId: string;
  idempotencyKey: string | null;
}

function RequiredConsentsStep({
  userId,
  documents,
  activeRecords,
  onCompleted,
}: {
  userId: string;
  documents: ConsentDocument[];
  activeRecords: ConsentRecord[];
  onCompleted: () => void;
}) {
  const queryClient = useQueryClient();
  const mutation = useConsentMutation(userId);
  const missingDocs = React.useMemo(
    () => findMissingRequiredDocuments(documents, activeRecords),
    [documents, activeRecords],
  );

  const [checked, setChecked] = React.useState<Record<string, boolean>>({});
  const [grantTokens, setGrantTokens] = React.useState<
    Record<string, PendingGrantMeta>
  >({});
  const [validationError, setValidationError] = React.useState<string | null>(
    null,
  );
  const [apiError, setApiError] = React.useState<{
    status: AuthApiErrorCode;
    requestId?: string;
  } | null>(null);
  const [genericError, setGenericError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const activeVersions = React.useMemo(() => {
    const map = new Map<ConsentPurpose, ConsentRecord>();
    for (const record of activeRecords) {
      if (record.revokedAt === null) map.set(record.purpose, record);
    }
    return map;
  }, [activeRecords]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError(null);
    setApiError(null);
    setGenericError(null);

    const unchecked = missingDocs.filter((doc) => !checked[doc.purpose]);
    if (unchecked.length > 0) {
      setValidationError(
        "Baca dan centang seluruh persetujuan wajib di atas untuk melanjutkan.",
      );
      return;
    }

    setSubmitting(true);
    try {
      for (const doc of missingDocs) {
        const existingMeta = grantTokens[doc.purpose];
        const consentId = existingMeta?.consentId ?? crypto.randomUUID();
        const idempotencyKey =
          existingMeta?.idempotencyKey ?? crypto.randomUUID();

        // Persist ID & key across retries so retries replay the exact payload (D-020, D-021).
        setGrantTokens((prev) => ({
          ...prev,
          [doc.purpose]: { consentId, idempotencyKey },
        }));

        try {
          await mutation.mutateAsync({
            purpose: doc.purpose,
            version: doc.version,
            granted: true,
            consentId,
            idempotencyKey,
          });
          setGrantTokens((prev) => {
            const next = { ...prev };
            delete next[doc.purpose];
            return next;
          });
        } catch (error) {
          if (error instanceof ApiClientError) {
            if (error.status === 409) {
              setGrantTokens((prev) => {
                const next = { ...prev };
                delete next[doc.purpose];
                return next;
              });
              await queryClient.invalidateQueries({
                queryKey: queryKeys.consents(userId),
              });
            }
            if ([409, 422, 429, 503].includes(error.status)) {
              setApiError({
                status: error.status as AuthApiErrorCode,
                requestId: error.requestId,
              });
              return;
            }
          }
          setGenericError(authErrorMessage(error));
          return;
        }
      }

      await queryClient.invalidateQueries({
        queryKey: queryKeys.consents(userId),
      });
      onCompleted();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <p className="text-xs font-semibold text-primary">
          Langkah 2 dari 2 · Ketentuan dan Privasi
        </p>
        <p className="text-sm text-muted-foreground">
          Baca dokumen berikut lalu centang persetujuan untuk mulai menggunakan akunmu.
        </p>
      </div>

      <ul className="flex flex-col gap-2.5">
        {documents.map((doc) => {
          const meta = CONSENT_PURPOSES.find(
            (item) => item.purpose === doc.purpose,
          );
          const alreadyActive =
            activeVersions.get(doc.purpose)?.version === doc.version;
          const isChecked = alreadyActive || Boolean(checked[doc.purpose]);
          const inputId = `onboarding-consent-${doc.purpose}`;
          return (
            <li
              key={doc.purpose}
              className={`flex flex-col gap-2.5 rounded-xl border p-3.5 transition-colors ${
                isChecked
                  ? "border-primary/35 bg-secondary/40"
                  : "border-border/75 bg-background/60"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-foreground">
                  {meta?.label ?? doc.purpose}
                </span>
                <a
                  href={doc.documentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-sm text-xs font-semibold text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Baca dokumen
                </a>
              </div>

              <label
                htmlFor={inputId}
                className="flex cursor-pointer items-start gap-3 text-sm text-foreground"
              >
                <Checkbox
                  id={inputId}
                  checked={isChecked}
                  disabled={alreadyActive || submitting}
                  onChange={(event) => {
                    const value = event.target.checked;
                    setChecked((prev) => ({ ...prev, [doc.purpose]: value }));
                  }}
                />
                <span className="leading-snug">
                  {alreadyActive ? (
                    <>
                      Sudah disetujui
                      <span className="sr-only"> (versi {doc.version})</span>.
                    </>
                  ) : (
                    <>
                      Saya telah membaca dan menyetujui{" "}
                      {meta?.label ?? doc.purpose}
                      <span className="sr-only"> versi {doc.version}</span>.
                    </>
                  )}
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      {validationError ? <AuthErrorNotice message={validationError} /> : null}
      {apiError ? (
        <ApiErrorNotice
          status={apiError.status}
          context="consent"
          requestId={apiError.requestId}
        />
      ) : null}
      {genericError ? <AuthErrorNotice message={genericError} /> : null}

      <Button
        type="submit"
        className="min-h-11 rounded-xl font-semibold shadow-[var(--control-shadow)]"
        disabled={submitting}
      >
        {submitting ? "Menyimpan persetujuan…" : "Simpan persetujuan & lanjutkan"}
      </Button>
    </form>
  );
}

export function OnboardingFlow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const session = useSession();
  const profile = useProfile(session.userId);
  const profileReady = Boolean(session.userId && profile.data);
  const consents = useActiveConsents(session.userId, profileReady);
  const consentVersions = useRequiredConsentDocuments(
    session.userId,
    profileReady,
  );

  const defaultHome = resolveDefaultHomeForRoles(profile.data?.roles);
  const rawContinue = resolveContinueTarget(
    searchParams.get("lanjut"),
    defaultHome,
  );
  const continueTarget = rawContinue.startsWith("/onboarding")
    ? defaultHome
    : rawContinue;

  const missingDocs = React.useMemo(() => {
    if (!consentVersions.data || !consents.data) return null;
    if (consentVersions.data.length === 0) return null;
    return findMissingRequiredDocuments(consentVersions.data, consents.data);
  }, [consentVersions.data, consents.data]);

  const navigateNext = React.useCallback(() => {
    router.replace(continueTarget);
    router.refresh();
  }, [router, continueTarget]);

  React.useEffect(() => {
    if (!session.loading && !session.userId) {
      router.replace("/login?lanjut=%2Fonboarding");
    }
  }, [session.loading, session.userId, router]);

  React.useEffect(() => {
    if (profileReady && missingDocs && missingDocs.length === 0) {
      navigateNext();
    }
  }, [profileReady, missingDocs, navigateNext]);

  if (session.loading) {
    return <LoadingState label="Memeriksa sesi…" />;
  }

  if (!session.userId) {
    return <LoadingState label="Mengarahkan ke halaman masuk…" />;
  }

  if (profile.isPending) {
    return <LoadingState label="Memeriksa status profil…" />;
  }

  if (isProfileSetupRequiredError(profile.error)) {
    // Guard `session.username`: only accounts that came through /register have
    // it, so Google OAuth still gets the form to pick its own username.
    return (
      <div className="flex flex-col gap-4">
        <BootstrapProfileStep
          userId={session.userId}
          suggestedPseudonym={session.username}
          autoBootstrap={Boolean(session.username)}
        />
        <OnboardingSignOutButton />
      </div>
    );
  }

  if (profile.isError) {
    return (
      <div className="flex flex-col gap-4">
        <AuthErrorNotice message={authErrorMessage(profile.error)} />
        <p className="text-sm text-muted-foreground">
          Pastikan email akunmu sudah terverifikasi lewat tautan di kotak masuk.
          Kamu tetap bisa memakai Jeda tanpa masuk.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/verifikasi-email">Kirim ulang verifikasi</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/jeda">Buka Jeda</Link>
          </Button>
        </div>
        <OnboardingSignOutButton />
      </div>
    );
  }

  if (consentVersions.isPending || consents.isPending) {
    return <LoadingState label="Memuat dokumen persetujuan…" />;
  }

  if (consentVersions.isError) {
    const status =
      consentVersions.error instanceof ApiClientError
        ? consentVersions.error.status
        : 503;
    const requestId =
      consentVersions.error instanceof ApiClientError
        ? consentVersions.error.requestId
        : undefined;
    return (
      <div className="flex flex-col gap-4">
        {status === 503 ? (
          <ApiErrorNotice status={503} context="consent" requestId={requestId} />
        ) : (
          <AuthErrorNotice message={authErrorMessage(consentVersions.error)} />
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void consentVersions.refetch()}
          >
            Coba muat ulang
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/jeda">Buka Jeda tanpa masuk</Link>
          </Button>
        </div>
        <OnboardingSignOutButton />
      </div>
    );
  }

  if (consents.isError || !consentVersions.data || !consents.data || !missingDocs) {
    return (
      <div className="flex flex-col gap-4">
        <AuthErrorNotice
          message={
            consents.isError
              ? authErrorMessage(consents.error)
              : "Dokumen persetujuan wajib belum tersedia di server."
          }
        />
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              void consentVersions.refetch();
              void consents.refetch();
            }}
          >
            Coba muat ulang
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/jeda">Buka Jeda tanpa masuk</Link>
          </Button>
        </div>
        <OnboardingSignOutButton />
      </div>
    );
  }

  if (missingDocs.length === 0) {
    return <LoadingState label="Menuju ruang pemulihan…" />;
  }

  return (
    <div className="flex flex-col gap-4">
      <RequiredConsentsStep
        userId={session.userId}
        documents={consentVersions.data}
        activeRecords={consents.data}
        onCompleted={navigateNext}
      />
      <OnboardingSignOutButton />
    </div>
  );
}
