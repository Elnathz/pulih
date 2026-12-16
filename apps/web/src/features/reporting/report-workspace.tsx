"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  ExternalLink,
  Info,
  Paperclip,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/features/auth/use-session";
import { formatDateTimeId } from "@/lib/format";
import {
  DESCRIPTION_MAX_LENGTH,
  NON_CLICK_NOTICE,
  PLATFORM_MAX_LENGTH,
  REPORT_CATEGORIES,
  REPORT_EVIDENCE_MAX_BYTES,
  REPORT_EVIDENCE_MAX_ITEMS,
  REPORT_EVIDENCE_MIMES,
  TARGET_MAX_LENGTH,
  reportEvidenceValidationError,
  type CreateGamblingReportResult,
  type ReportEvidenceInput,
} from "./constants";
import { useCreateReport, useSignEvidenceUpload, reportingErrorMessage } from "./reporting-api";
import { reportFormSchema, type ReportFormValues } from "./schema";

type SubmittedEvidence = ReportEvidenceInput;

/**
 * Local datetime string the API accepts as an ISO date-time. Computed on the
 * client after mount: a `new Date()` during render breaks static prerendering.
 */
function localNow(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate(),
  )}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

/**
 * Public Lapor Judol workspace (`D-035`, PRD F08, TDD 6.2).
 *
 * Guests can report without an account; only signed-in users may attach
 * evidence, because the upload endpoints are `@Roles('USER')`. Targets are
 * displayed as plain text: the server defangs them and the official channel is
 * rendered as a separate, explicit link.
 */
export function ReportWorkspace() {
  const session = useSession();
  const signedIn = Boolean(session.userId);
  const createReport = useCreateReport();
  const signUpload = useSignEvidenceUpload();

  const [result, setResult] = React.useState<CreateGamblingReportResult | null>(
    null,
  );
  const [formError, setFormError] = React.useState<string | null>(null);
  const [evidence, setEvidence] = React.useState<SubmittedEvidence[]>([]);
  const [evidenceError, setEvidenceError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ReportFormValues>({
    resolver: zodResolver(reportFormSchema),
    defaultValues: {
      category: "SITE_URL",
      platform: "",
      target: "",
      description: "",
      // Filled after mount: the current time cannot be computed during render
      // without breaking static prerendering of this public route.
      observedAt: "",
      enableTracking: true,
    },
  });

  React.useEffect(() => {
    setValue("observedAt", localNow(), { shouldValidate: false });
  }, [setValue]);

  const busy = isSubmitting || createReport.isPending || signUpload.isPending;

  async function addEvidence(selected: FileList | null) {
    if (!selected) return;
    setEvidenceError(null);
    for (const file of Array.from(selected)) {
      const invalid = reportEvidenceValidationError(file);
      if (invalid) {
        setEvidenceError(invalid);
        return;
      }
      if (evidence.length >= REPORT_EVIDENCE_MAX_ITEMS) {
        setEvidenceError(
          `Maksimal ${REPORT_EVIDENCE_MAX_ITEMS} berkas per laporan.`,
        );
        return;
      }
      try {
        const uploaded = await signUpload.mutateAsync(file);
        setEvidence((current) => [...current, uploaded]);
      } catch (error) {
        setEvidenceError(reportingErrorMessage(error));
        return;
      }
    }
  }

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const created = await createReport.mutateAsync({
        category: values.category,
        platform: values.platform.trim(),
        target: values.target.trim(),
        ...(values.description?.trim()
          ? { description: values.description.trim() }
          : {}),
        observedAt: new Date(values.observedAt).toISOString(),
        enableTracking: values.enableTracking,
        ...(evidence.length > 0 ? { evidences: evidence } : {}),
      });
      setResult(created);
      setEvidence([]);
      reset({
        category: "SITE_URL",
        platform: "",
        target: "",
        description: "",
        observedAt: localNow(),
        enableTracking: true,
      });
    } catch (error) {
      setFormError(reportingErrorMessage(error));
    }
  });

  function startNewReport() {
    setResult(null);
    setFormError(null);
    setEvidence([]);
    setEvidenceError(null);
    reset({
      category: "SITE_URL",
      platform: "",
      target: "",
      description: "",
      observedAt: localNow(),
      enableTracking: true,
    });
  }

  if (result) {
    return <ReportReceipt result={result} onReset={startNewReport} />;
  }

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-5 border-b border-border pb-8 sm:flex-row sm:items-end sm:justify-between sm:pb-10">
        <div className="flex flex-col gap-4">
          <p className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground">
            <ShieldAlert className="size-3.5 text-primary" aria-hidden="true" />
            Tanpa perlu akun
          </p>
          <h1 className="font-display text-[2rem] font-bold leading-[1.08] tracking-[-0.025em] text-foreground sm:text-[3.25rem] sm:leading-[1.05] lg:text-[3.5rem]">
            Lapor Judol
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Laporkan situs, akun, atau rekening yang mempromosikan judi online.
            Kami catat laporanmu, lalu kamu meneruskan ke kanal resmi pemerintah
            lewat tautan yang kami sediakan.
          </p>
        </div>

        <Button
          asChild
          variant="outline"
          className="min-h-11 w-full shrink-0 px-5 sm:w-auto"
        >
          <Link
            href="/lapor/status"
            className="inline-flex items-center justify-center gap-2"
          >
            <SearchCheck className="size-4 text-primary" aria-hidden="true" />
            <span>Cek status laporan</span>
          </Link>
        </Button>
      </header>

      <div className="grid items-start gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Card>
            <CardHeader>
              <CardTitle>Yang kamu laporkan</CardTitle>
              <CardDescription>
                Tulis apa adanya. Tautan dan rekening ditampilkan sebagai teks biasa,
                tidak pernah diklik sistem kami.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
                <FormField
                  id="report-category"
                  label="Jenis"
                  error={errors.category?.message}
                >
                  <Select id="report-category" {...register("category")}>
                    {REPORT_CATEGORIES.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </FormField>

                <FormField
                  id="report-platform"
                  label="Tempatnya"
                  hint="Contoh: Instagram, situs web, atau aplikasi pesan."
                  error={errors.platform?.message}
                >
                  <Input
                    id="report-platform"
                    maxLength={PLATFORM_MAX_LENGTH}
                    aria-invalid={errors.platform ? true : undefined}
                    {...register("platform")}
                  />
                </FormField>

                <FormField
                  id="report-target"
                  label="Yang dilaporkan"
                  hint="Tulis alamat, nama akun, atau nomor rekening sebagai teks biasa."
                  error={errors.target?.message}
                >
                  <Textarea
                    id="report-target"
                    rows={3}
                    maxLength={TARGET_MAX_LENGTH}
                    aria-invalid={errors.target ? true : undefined}
                    {...register("target")}
                  />
                </FormField>

                <FormField
                  id="report-description"
                  label="Catatan tambahan (opsional)"
                  hint={`Maksimal ${DESCRIPTION_MAX_LENGTH} karakter.`}
                  error={errors.description?.message}
                >
                  <Textarea
                    id="report-description"
                    rows={4}
                    maxLength={DESCRIPTION_MAX_LENGTH}
                    {...register("description")}
                  />
                </FormField>

                <FormField
                  id="report-observed-at"
                  label="Kapan kamu melihatnya"
                  error={errors.observedAt?.message}
                >
                  <Input
                    id="report-observed-at"
                    type="datetime-local"
                    {...register("observedAt")}
                  />
                </FormField>

                <EvidenceField
                  signedIn={signedIn}
                  evidence={evidence}
                  error={evidenceError}
                  busy={busy}
                  onAdd={addEvidence}
                  onRemove={(index) =>
                    setEvidence((current) =>
                      current.filter((_, position) => position !== index),
                    )
                  }
                />

                {formError ? (
                  <Alert variant="destructive">
                    <div className="flex items-start gap-3">
                      <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                      <div className="flex flex-col gap-1">
                        <AlertTitle>Laporan belum terkirim</AlertTitle>
                        <AlertDescription>{formError}</AlertDescription>
                      </div>
                    </div>
                  </Alert>
                ) : null}

                <Button type="submit" disabled={busy} className="min-h-11 sm:w-fit sm:px-6">
                  {busy ? "Mengirim…" : "Kirim laporan"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <aside
          aria-label="Panduan pelaporan"
          className="flex flex-col gap-4 lg:col-span-4"
        >
          <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:p-6">
            <h2 className="text-base font-semibold text-foreground">
              Alur pelaporan singkat
            </h2>
            <ol className="flex flex-col gap-3.5 text-sm">
              <li className="flex items-start gap-3">
                <span className="tabular-nums-idr flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary text-xs font-semibold text-primary">
                  01
                </span>
                <p className="leading-relaxed text-muted-foreground">
                  Tulis alamat situs, akun, atau rekening sebagai teks biasa tanpa
                  perlu membuka tautannya.
                </p>
              </li>
              <li className="flex items-start gap-3">
                <span className="tabular-nums-idr flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary text-xs font-semibold text-primary">
                  02
                </span>
                <p className="leading-relaxed text-muted-foreground">
                  Simpan kode lacak yang tampil sekali untuk memantau status
                  tinjauan moderator.
                </p>
              </li>
              <li className="flex items-start gap-3">
                <span className="tabular-nums-idr flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary text-xs font-semibold text-primary">
                  03
                </span>
                <p className="leading-relaxed text-muted-foreground">
                  Salin ringkasan aman dan teruskan ke kanal resmi AduanKonten
                  atau CekRekening.
                </p>
              </li>
            </ol>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-border/80 bg-muted/50 p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-lg bg-card text-primary ring-1 ring-border">
                <ShieldCheck className="size-4" aria-hidden="true" />
              </span>
              <h2 className="text-sm font-semibold text-foreground">
                Kamu tidak perlu akun
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Laporan bisa dikirim tanpa masuk. Hanya lampiran bukti yang butuh
              akun, supaya berkasnya terhubung ke pemilik yang jelas.
            </p>
          </div>

          <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="flex flex-col gap-1">
              <h2 className="text-sm font-semibold text-foreground">
                Kanal resmi tujuan
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Setelah dicatat di Pulih, kamu bisa meneruskan laporan ke portal
                resmi pemerintah berikut:
              </p>
            </div>
            <ul className="flex flex-col divide-y divide-border border-t border-border text-sm">
              <li className="flex items-center justify-between gap-3 py-3">
                <div className="flex flex-col">
                  <span className="font-medium text-foreground">AduanKonten.id</span>
                  <span className="text-xs text-muted-foreground">
                    Situs &amp; akun promosi judol
                  </span>
                </div>
                <a
                  href="https://aduankonten.id/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-1 text-xs font-medium text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span>Buka</span>
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              </li>
              <li className="flex items-center justify-between gap-3 pt-3">
                <div className="flex flex-col">
                  <span className="font-medium text-foreground">CekRekening.id</span>
                  <span className="text-xs text-muted-foreground">
                    Rekening terindikasi ilegal
                  </span>
                </div>
                <a
                  href="https://cekrekening.id/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-1 text-xs font-medium text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span>Buka</span>
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              </li>
            </ul>
            <p className="border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
              Format aman: tulis alamat situs atau nomor rekening sebagai teks
              biasa. Sistem kami tidak pernah membuka tautan yang dikirim.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function EvidenceField({
  signedIn,
  evidence,
  error,
  busy,
  onAdd,
  onRemove,
}: {
  signedIn: boolean;
  evidence: SubmittedEvidence[];
  error: string | null;
  busy: boolean;
  onAdd: (files: FileList | null) => void;
  onRemove: (index: number) => void;
}) {
  if (!signedIn) {
    return (
      <Alert>
        <div className="flex items-start gap-3">
          <Paperclip className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div className="flex flex-col gap-1">
            <AlertTitle>Lampiran bukti butuh akun</AlertTitle>
            <AlertDescription>
              Masuk dulu untuk melampirkan bukti. Laporan tanpa lampiran tetap
              terkirim dan tetap kami tinjau.{" "}
              <Link
                href="/login?lanjut=%2Flapor"
                className="rounded-sm font-medium text-foreground underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Masuk untuk melampirkan bukti
              </Link>
            </AlertDescription>
          </div>
        </div>
      </Alert>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <FormField
        id="report-evidence"
        label="Bukti (opsional)"
        hint={`PDF, JPEG, atau PNG. Maks ${Math.round(
          REPORT_EVIDENCE_MAX_BYTES / 1_048_576,
        )} MiB per berkas, maksimal ${REPORT_EVIDENCE_MAX_ITEMS} berkas.`}
        error={error ?? undefined}
      >
        <Input
          id="report-evidence"
          type="file"
          multiple
          accept={REPORT_EVIDENCE_MIMES.join(",")}
          disabled={busy || evidence.length >= REPORT_EVIDENCE_MAX_ITEMS}
          onChange={(event) => {
            void onAdd(event.target.files);
            event.target.value = "";
          }}
        />
      </FormField>
      {evidence.length > 0 ? (
        <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
          {evidence.map((item, index) => (
            <li key={item.objectKey} className="flex items-center justify-between gap-2">
              <span>{item.mime}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onRemove(index)}
                disabled={busy}
              >
                Hapus
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/**
 * Receipt screen. The guest tracking token is shown exactly once: it is the
 * only way a guest can reopen the report, and the API never returns it again.
 */
function ReportReceipt({
  result,
  onReset,
}: {
  result: CreateGamblingReportResult;
  onReset: () => void;
}) {
  const [copied, setCopied] = React.useState(false);
  const [copiedSummary, setCopiedSummary] = React.useState(false);

  async function copyToken() {
    if (!result.guestTrackingToken) return;
    try {
      await navigator.clipboard.writeText(result.guestTrackingToken);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(result.safeSummary);
      setCopiedSummary(true);
    } catch {
      setCopiedSummary(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <p className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground">
          <CheckCircle2 className="size-3.5 text-primary" aria-hidden="true" />
          Laporan tercatat
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Terima kasih sudah melapor
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Nomor laporanmu <span className="font-medium text-foreground">{result.id}</span>.
          Statusnya sekarang{" "}
          <span className="font-medium text-foreground">terkirim</span> dan akan
          ditinjau moderator.
        </p>
      </div>

      {result.guestTrackingToken ? (
        <Alert>
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="flex flex-1 flex-col gap-2">
              <AlertTitle className="mb-0">Simpan kode lacak ini</AlertTitle>
              <AlertDescription>
                Kode ini hanya tampil sekali. Pakai untuk melihat status tanpa
                akun.
              </AlertDescription>
              <code className="break-all rounded-md border border-border bg-muted px-2 py-1 text-xs text-foreground">
                {result.guestTrackingToken}
              </code>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={copyToken}
                >
                  {copied ? "Tersalin" : "Salin kode lacak"}
                </Button>
                <Link
                  href="/lapor/status"
                  className="rounded-sm text-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Cek status laporan
                </Link>
              </div>
            </div>
          </div>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Ringkasan untuk kanal resmi</CardTitle>
          <CardDescription>{NON_CLICK_NOTICE}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p
            data-testid="safe-summary"
            className="whitespace-pre-line break-words rounded-md border border-border bg-muted/40 p-3 text-sm text-foreground"
          >
            {result.safeSummary}
          </p>
          <div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={copySummary}
            >
              {copiedSummary ? "Ringkasan tersalin" : "Salin ringkasan"}
            </Button>
          </div>
          <div className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-foreground">
              Teruskan ke kanal resmi
            </span>
            <Link
              href={result.officialChannel.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center gap-1 rounded-sm text-foreground underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {result.officialChannel.name}
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </Link>
            <span className="text-muted-foreground">
              {result.officialChannel.guidance}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">{result.nonRewardNotice}</p>
          <p className="text-xs text-muted-foreground">
            Dicatat {formatDateTimeId(result.createdAt)}.
          </p>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" onClick={onReset}>
          Buat laporan lagi
        </Button>
        {result.reporterType === "USER" ? (
          <Link
            href="/laporan-saya"
            className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Lihat laporan saya
          </Link>
        ) : !result.guestTrackingToken ? (
          <Link
            href="/lapor/status"
            className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Cek status laporan
          </Link>
        ) : null}
      </div>
    </div>
  );
}
