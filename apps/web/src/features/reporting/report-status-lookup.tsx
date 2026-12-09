"use client";

import * as React from "react";
import Link from "next/link";
import { Info, Search } from "lucide-react";
import { ErrorState } from "@/components/shared/error-state";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
import { formatDateTimeId } from "@/lib/format";
import {
  LAST_REPORT_ID_STORAGE_KEY,
  NON_CLICK_NOTICE,
  REPORT_STATUS_LABELS,
} from "./constants";
import {
  readGuestReportToken,
  reportingErrorMessage,
  useReportDetail,
} from "./reporting-api";

/**
 * Guest status lookup (`D-035`, TDD 6.2). The token always travels in the
 * `X-Report-Token` header; it is never placed in the URL.
 *
 * The API answers 404 both for an unknown id and a wrong token, so this screen
 * deliberately cannot tell the user which one is wrong.
 */
export function ReportStatusLookup() {
  const [reportId, setReportId] = React.useState("");
  const [token, setToken] = React.useState("");
  const [submitted, setSubmitted] = React.useState<{
    reportId: string;
    token: string;
    attempt: number;
  } | null>(null);
  const [fieldError, setFieldError] = React.useState<string | null>(null);
  const [prefillNote, setPrefillNote] = React.useState<string | null>(null);

  /**
   * Prefill is user-initiated rather than an effect: reading `sessionStorage`
   * during render would differ between the server HTML and the first client
   * render, and a synchronous setState in an effect triggers cascading renders.
   */
  function fillLastReport() {
    const remembered =
      typeof window === "undefined"
        ? null
        : window.sessionStorage.getItem(LAST_REPORT_ID_STORAGE_KEY);
    const stored = remembered ? readGuestReportToken(remembered) : null;
    if (!remembered || !stored) {
      setPrefillNote(
        "Belum ada laporan terakhir di tab ini. Tempel nomor dan kodenya dari layar tanda terima.",
      );
      return;
    }
    setPrefillNote(null);
    setFieldError(null);
    setReportId(remembered);
    setToken(stored);
  }

  const detail = useReportDetail(submitted?.reportId ?? null, {
    guestToken: submitted?.token ?? null,
    attempt: submitted?.attempt ?? 0,
    enabled: Boolean(submitted),
  });

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanId = reportId.trim();
    const cleanToken = token.trim();
    if (!cleanId) {
      setFieldError("Isi nomor laporan dulu.");
      return;
    }
    if (!cleanToken) {
      setFieldError("Isi kode lacak dulu.");
      return;
    }
    setFieldError(null);
    setSubmitted((previous) => ({
      reportId: cleanId,
      token: cleanToken,
      attempt: (previous?.attempt ?? 0) + 1,
    }));
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <Badge variant="outline" className="w-fit">
          Tanpa perlu akun
        </Badge>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Cek status laporan
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Masukkan nomor laporan dan kode lacak yang kamu simpan saat mengirim
          laporan. Kode hanya dipakai untuk membuka laporan ini.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Buka laporanmu</CardTitle>
          <CardDescription>
            Nomor laporan berupa UUID yang tampil di layar tanda terima.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} noValidate className="flex flex-col gap-4">
            <FormField
              id="lookup-report-id"
              label="Nomor laporan"
              error={fieldError?.startsWith("Isi nomor") ? fieldError : undefined}
            >
              <Input
                id="lookup-report-id"
                value={reportId}
                aria-invalid={fieldError?.startsWith("Isi nomor") ? true : undefined}
                onChange={(event) => {
                  setReportId(event.target.value);
                  if (fieldError?.startsWith("Isi nomor")) setFieldError(null);
                }}
                autoComplete="off"
                spellCheck={false}
              />
            </FormField>
            <FormField
              id="lookup-report-token"
              label="Kode lacak"
              hint="Kode panjang yang hanya tampil sekali saat laporan dikirim."
              error={fieldError?.startsWith("Isi kode") ? fieldError : undefined}
            >
              <Input
                id="lookup-report-token"
                value={token}
                aria-invalid={fieldError?.startsWith("Isi kode") ? true : undefined}
                onChange={(event) => {
                  setToken(event.target.value);
                  if (fieldError?.startsWith("Isi kode")) setFieldError(null);
                }}
                autoComplete="off"
                spellCheck={false}
              />
            </FormField>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit">
                <Search className="h-4 w-4" aria-hidden="true" />
                Lihat status
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={fillLastReport}
              >
                Pakai laporan terakhir
              </Button>
            </div>
            {prefillNote ? (
              <p className="text-sm text-muted-foreground">{prefillNote}</p>
            ) : null}
          </form>
        </CardContent>
      </Card>

      {submitted && detail.isError ? (
        <ErrorState
          title="Laporan tidak bisa dibuka"
          description={reportingErrorMessage(detail.error)}
          onRetry={() => void detail.refetch()}
        />
      ) : null}

      {submitted && detail.isSuccess ? (
        <ReportStatusDetail detail={detail.data} />
      ) : null}

      <Alert variant="muted">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div className="flex flex-col gap-1">
            <AlertTitle>Kenapa status bisa sama</AlertTitle>
            <AlertDescription>
              Nomor laporan yang tidak ada dan kode lacak yang salah sengaja
              dijawab sama, supaya laporan orang lain tidak bisa ditebak.
            </AlertDescription>
          </div>
        </div>
      </Alert>
    </div>
  );
}

/**
 * Shared detail body for the guest lookup and the owner list. `safeSummary` is
 * plain text; the official channel is the only clickable link.
 */
export function ReportStatusDetail({
  detail,
}: {
  detail: {
    id: string;
    platform: string;
    targetDisplay: string;
    status: keyof typeof REPORT_STATUS_LABELS;
    safeSummary: string;
    officialChannel: { name: string; url: string; guidance: string };
    statusHistories: ReadonlyArray<{
      id: string;
      toStatus: keyof typeof REPORT_STATUS_LABELS;
      createdAt: string;
    }>;
    updatedAt: string;
  };
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{REPORT_STATUS_LABELS[detail.status]}</Badge>
          <span className="text-xs text-muted-foreground">
            Diperbarui {formatDateTimeId(detail.updatedAt)}
          </span>
        </div>
        <CardTitle className="pt-1">{detail.platform}</CardTitle>
        <CardDescription className="break-words">
          {detail.targetDisplay}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium text-foreground">
            Ringkasan untuk kanal resmi
          </span>
          <p className="text-xs text-muted-foreground">{NON_CLICK_NOTICE}</p>
          <p
            data-testid="safe-summary"
            className="whitespace-pre-line break-words rounded-md border border-border bg-muted/40 p-3 text-sm text-foreground"
          >
            {detail.safeSummary}
          </p>
        </div>

        <div className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-foreground">Kanal resmi</span>
          <Link
            href={detail.officialChannel.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit items-center gap-1 rounded-sm text-foreground underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {detail.officialChannel.name}
          </Link>
          <span className="text-muted-foreground">
            {detail.officialChannel.guidance}
          </span>
        </div>

        {detail.statusHistories.length > 0 ? (
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium text-foreground">
              Riwayat status
            </span>
            <ul className="flex list-none flex-col gap-1 text-sm text-muted-foreground">
              {detail.statusHistories.map((item) => (
                <li key={item.id} className="flex flex-wrap gap-x-2">
                  <span className="text-foreground">
                    {REPORT_STATUS_LABELS[item.toStatus]}
                  </span>
                  <span>{formatDateTimeId(item.createdAt)}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}