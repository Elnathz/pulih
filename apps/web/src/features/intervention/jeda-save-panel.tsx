"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Lock } from "lucide-react";
import type { ConsentRecord, UserProfile } from "@pulih/contracts";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiClientError } from "@/lib/api/client";
import { safeErrorMessage } from "@/lib/api/error-copy";
import type { SessionStatus } from "@/features/auth/use-session";
import type {
  CreateInterventionSessionPayload,
  InterventionSession,
  InterventionTrigger,
} from "./constants";
import {
  useCreateInterventionSession,
  useGrantInterventionConsent,
  type OptionalConsentVersion,
} from "./intervention-api";
import { createInterventionSessionSchema } from "./schema";

interface JedaSavePanelProps {
  sessionStatus: SessionStatus;
  userId: string | null;
  profile: UserProfile | null;
  profileLoading: boolean;
  profileError: unknown;
  consents: ConsentRecord[] | undefined;
  consentsLoading: boolean;
  consentsError: unknown;
  optionalVersions: OptionalConsentVersion[] | undefined;
  templateId: string;
  isFallbackTemplate: boolean;
  triggerCode: InterventionTrigger;
  beforeLevel: number | null;
  afterLevel: number | null;
  chosenActions: string[];
  skippedSteps: boolean;
  readyForKarya: boolean;
  highDistress: boolean;
  onSaved: (saved: InterventionSession) => void;
}

function describeSaveError(error: unknown): string {
  if (!(error instanceof ApiClientError)) {
    return "Sesi belum dapat disimpan sekarang. Panduan Jeda tetap aman kamu gunakan.";
  }
  if (error.status === 401) {
    return "Sesi loginmu kedaluwarsa. Kamu tetap bisa lanjut memakai Jeda, atau masuk ulang jika ingin menyimpan riwayat.";
  }
  if (error.status === 403) {
    return "Simpan sesi belum diizinkan: pastikan profil aktif, Terms/Privacy aktif, dan izin opsional Jeda sudah dinyalakan.";
  }
  if (error.status === 409) {
    return "Permintaan simpan sebelumnya memakai kunci yang sama untuk pilihan berbeda. Silakan tekan simpan sekali lagi.";
  }
  if (error.status === 422) {
    return "Template atau pilihan langkah belum cocok dengan versi aktif server. Muat ulang panduan lalu coba lagi.";
  }
  if (error.status === 429) {
    return "Terlalu banyak percobaan simpan beruntun. Tunggu sejenak sebelum mencoba lagi.";
  }
  return safeErrorMessage(error);
}

/**
 * Optional persistence panel (`PRD FR-11.2`): never fires any write for guests
 * and respects opt-in `intervention` consent discovery (`PR #18`).
 */
export function JedaSavePanel({
  sessionStatus,
  userId,
  profile,
  profileLoading,
  profileError,
  consents,
  consentsLoading,
  consentsError,
  optionalVersions,
  templateId,
  isFallbackTemplate,
  triggerCode,
  beforeLevel,
  afterLevel,
  chosenActions,
  skippedSteps,
  readyForKarya,
  highDistress,
  onSaved,
}: JedaSavePanelProps) {
  const createSession = useCreateInterventionSession(userId);
  const grantConsent = useGrantInterventionConsent(userId);
  const [savedResult, setSavedResult] = React.useState<{
    signature: string;
    session: InterventionSession;
  } | null>(null);

  const sessionKeyRef = React.useRef<{ signature: string; key: string } | null>(
    null,
  );
  const consentAttemptRef = React.useRef<{
    version: string;
    consentId: string;
    idempotencyKey: string;
  } | null>(null);

  const payload = React.useMemo<CreateInterventionSessionPayload>(() => {
    return {
      templateId,
      triggerCode,
      ...(beforeLevel !== null ? { beforeLevel } : {}),
      ...(afterLevel !== null ? { afterLevel } : {}),
      chosenActions,
      skippedSteps,
      readyForKarya: highDistress ? false : readyForKarya,
      completed: true,
    };
  }, [
    templateId,
    triggerCode,
    beforeLevel,
    afterLevel,
    chosenActions,
    skippedSteps,
    readyForKarya,
    highDistress,
  ]);

  const payloadSignature = React.useMemo(
    () => JSON.stringify(payload),
    [payload],
  );
  const savedSession =
    savedResult?.signature === payloadSignature ? savedResult.session : null;

  if (sessionStatus === "memuat") {
    return (
      <p className="text-sm text-muted-foreground">
        Memeriksa status sesi akun...
      </p>
    );
  }

  if (sessionStatus !== "masuk" || !userId) {
    return (
      <Alert variant="muted">
        <Lock className="mb-1 h-4 w-4 text-muted-foreground" aria-hidden="true" />
        <AlertTitle>Mode tamu — sesi tidak disimpan</AlertTitle>
        <AlertDescription className="space-y-2">
          <span className="block">
            Pilihan pemicu, intensitas, dan langkahmu hanya ada di halaman ini
            dan tidak dikirim ke server.
          </span>
          <span className="flex flex-wrap gap-2 pt-1">
            <Button asChild size="sm" variant="outline" className="min-h-11">
              <Link href="/login?lanjut=%2Fjeda">Masuk untuk simpan opsional</Link>
            </Button>
          </span>
        </AlertDescription>
      </Alert>
    );
  }

  if (profileError instanceof ApiClientError && profileError.status === 401) {
    return (
      <Alert variant="muted">
        <AlertTitle>Sesi akun kedaluwarsa</AlertTitle>
        <AlertDescription className="space-y-2">
          <span className="block">
            Panduan Jeda dan rujukan resmi tetap bisa dipakai tanpa hambatan.
            Masuk ulang hanya jika kamu ingin menyimpan riwayat Jeda.
          </span>
          <Button asChild size="sm" variant="outline" className="min-h-11">
            <Link href="/login?sesi=kedaluwarsa&lanjut=%2Fjeda">Masuk ulang</Link>
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (
    profileError instanceof ApiClientError &&
    profileError.code === "PROFILE_SETUP_REQUIRED"
  ) {
    return (
      <Alert variant="muted">
        <AlertTitle>Selesaikan pengaturan akun untuk menyimpan</AlertTitle>
        <AlertDescription className="space-y-2">
          <span className="block">
            Kamu belum melengkapi profil dan persetujuan dasar. Panduan Jeda
            tetap bisa langsung dipakai di sini.
          </span>
          <Button asChild size="sm" variant="outline" className="min-h-11">
            <Link href="/onboarding">Lanjutkan onboarding</Link>
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (profileLoading) {
    return (
      <p className="text-sm text-muted-foreground">
        Memuat profil untuk opsi simpan...
      </p>
    );
  }

  if (profileError || !profile) {
    return (
      <Alert variant="muted">
        <AlertTitle>Opsi simpan sesi belum dapat dimuat</AlertTitle>
        <AlertDescription>
          Status akunmu sedang gagal diperiksa. Panduan Jeda dan rujukan resmi
          tetap bisa langsung kamu gunakan di halaman ini.
        </AlertDescription>
      </Alert>
    );
  }

  const hasUserRole = profile.roles.includes("USER");
  if (!hasUserRole || profile.status !== "ACTIVE" || !profile.adultConfirmed) {
    return (
      <Alert variant="muted">
        <AlertTitle>Simpan riwayat belum tersedia untuk akun ini</AlertTitle>
        <AlertDescription>
          Simpan sesi Jeda hanya tersedia untuk akun pengguna pemulihan dengan
          status aktif. Seluruh panduan tetap bisa kamu gunakan.
        </AlertDescription>
      </Alert>
    );
  }

  const hasRequiredConsents =
    Boolean(consents?.some((item) => item.purpose === "terms" && item.revokedAt === null)) &&
    Boolean(consents?.some((item) => item.purpose === "privacy" && item.revokedAt === null));

  const hasInterventionConsent = Boolean(
    consents?.some(
      (item) => item.purpose === "intervention" && item.revokedAt === null,
    ),
  );

  const interventionConsentOption = optionalVersions?.find(
    (item) => item.purpose === "intervention",
  );

  if (consentsLoading) {
    return (
      <p className="text-sm text-muted-foreground">
        Memeriksa izin simpan riwayat Jeda...
      </p>
    );
  }

  if (consentsError) {
    return (
      <Alert variant="muted">
        <AlertTitle>Status persetujuan belum dapat diperiksa</AlertTitle>
        <AlertDescription>
          Opsi simpan riwayat ditahan sementara karena gagal memuat data izin.
          Panduan Jeda dan rujukan tetap bisa kamu gunakan penuh.
        </AlertDescription>
      </Alert>
    );
  }

  if (!hasRequiredConsents) {
    return (
      <Alert variant="muted">
        <AlertTitle>Persetujuan dasar belum aktif</AlertTitle>
        <AlertDescription className="space-y-2">
          <span className="block">
            Aktifkan persetujuan Ketentuan dan Privasi lebih dulu jika ingin
            menyimpan riwayat sesi ke akunmu.
          </span>
          <Button asChild size="sm" variant="outline" className="min-h-11">
            <Link href="/onboarding">Buka Persetujuan Akun</Link>
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (!hasInterventionConsent) {
    return (
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/40 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">Opsional</Badge>
          <p className="text-sm font-medium text-foreground">
            Izin simpan riwayat Jeda belum aktif
          </p>
        </div>
        {interventionConsentOption ? (
          <>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Menyimpan sesi Jeda bersifat sukarela dan hanya dapat dibaca olehmu.
              Versi persetujuan tersedia:{" "}
              <span className="font-medium text-foreground">
                {interventionConsentOption.version}
              </span>
              .
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                className="h-auto min-h-11 whitespace-normal text-left"
                disabled={grantConsent.isPending}
                onClick={() => {
                  const current = consentAttemptRef.current;
                  const attempt =
                    current && current.version === interventionConsentOption.version
                      ? current
                      : {
                          version: interventionConsentOption.version,
                          consentId: crypto.randomUUID(),
                          idempotencyKey: crypto.randomUUID(),
                        };
                  consentAttemptRef.current = attempt;
                  grantConsent.mutate(attempt, {
                    onSuccess: () => {
                      consentAttemptRef.current = null;
                    },
                    onError: (error) => {
                      if (
                        error instanceof ApiClientError &&
                        error.status === 409
                      ) {
                        consentAttemptRef.current = null;
                      }
                    },
                  });
                }}
              >
                {grantConsent.isPending
                  ? "Mengaktifkan izin..."
                  : "Aktifkan izin simpan sesi Jeda"}
              </Button>
              {interventionConsentOption.documentUrl ? (
                <a
                  href={interventionConsentOption.documentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center rounded-sm text-xs font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Baca ketentuan izin
                </a>
              ) : null}
            </div>
            {grantConsent.isError ? (
              <p role="alert" className="text-xs text-destructive">
                {describeSaveError(grantConsent.error)}
              </p>
            ) : null}
          </>
        ) : (
          <p className="text-xs leading-relaxed text-muted-foreground">
            Simpan sesi memerlukan pengaktifan izin opsional riwayat Jeda di
            konfigurasi server yang saat ini belum tersedia. Kamu tetap bisa
            memakai seluruh panduan Jeda dan melihat{" "}
            <Link
              href="/pengaturan"
              className="rounded-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Pengaturan persetujuan
            </Link>
            .
          </p>
        )}
      </div>
    );
  }

  if (isFallbackTemplate) {
    return (
      <Alert variant="muted">
        <AlertTitle>Mode luring statis aktif</AlertTitle>
        <AlertDescription>
          Panduan sedang dimuat dari cadangan statis di perangkat, sehingga sesi
          belum dapat disimpan ke server. Semua langkah dan rujukan tetap aktif.
        </AlertDescription>
      </Alert>
    );
  }

  const handleSaveSession = () => {
    const parsed = createInterventionSessionSchema.safeParse(payload);
    if (!parsed.success) return;

    const current = sessionKeyRef.current;
    const idempotencyKey =
      current && current.signature === payloadSignature
        ? current.key
        : crypto.randomUUID();
    sessionKeyRef.current = { signature: payloadSignature, key: idempotencyKey };

    createSession.mutate(
      { payload: parsed.data, idempotencyKey },
      {
        onSuccess: (data) => {
          sessionKeyRef.current = null;
          setSavedResult({ signature: payloadSignature, session: data });
          onSaved(data);
        },
        onError: (error) => {
          if (error instanceof ApiClientError && error.status === 409) {
            sessionKeyRef.current = null;
          }
        },
      },
    );
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-foreground">
            Simpan sesi Jeda ke riwayat pribadimu (opsional)
          </p>
          <p className="text-xs text-muted-foreground">
            Hanya kamu yang dapat melihat riwayat ini. Bisa dicabut kapan saja di{" "}
            <Link
              href="/pengaturan"
              className="rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Pengaturan
            </Link>
            .
          </p>
        </div>
        <Button
          type="button"
          className="min-h-11"
          disabled={createSession.isPending || Boolean(savedSession)}
          onClick={handleSaveSession}
        >
          {createSession.isPending
            ? "Menyimpan..."
            : savedSession
              ? "Sesi tersimpan"
              : "Simpan sesi Jeda"}
        </Button>
      </div>

      {savedSession ? (
        <Alert>
          <CheckCircle2 className="mb-1 h-4 w-4 text-primary" aria-hidden="true" />
          <AlertTitle>Sesi Jeda tersimpan</AlertTitle>
          <AlertDescription>
            Catatan Jeda berhasil disimpan ke riwayat pribadimu.
            {savedSession.highDistress
              ? " Karena dorongan tercatat berat, fokuskan dulu pada ketenangan dan rujukan bantuan."
              : null}
          </AlertDescription>
        </Alert>
      ) : null}

      {createSession.isError ? (
        <Alert variant="destructive">
          <AlertTitle>Gagal menyimpan sesi</AlertTitle>
          <AlertDescription>
            {describeSaveError(createSession.error)}
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
