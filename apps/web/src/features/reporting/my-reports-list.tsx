"use client";

import * as React from "react";
import Link from "next/link";
import { FileText } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSession } from "@/features/auth/use-session";
import { formatDateId } from "@/lib/format";
import { REPORT_STATUS_LABELS } from "./constants";
import { reportingErrorMessage, useMyReports } from "./reporting-api";

/**
 * Owner report list (`GET /reports/mine`, `@Roles('USER')`). Guests use the
 * token lookup instead, because a guest has no account to scope the query to.
 */
export function MyReportsList() {
  const session = useSession();
  const userId = session.userId;
  const enabled = session.status === "masuk" && Boolean(userId);
  const query = useMyReports(userId);

  const reports = React.useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  );

  if (session.loading) {
    return <LoadingState label="Menyiapkan daftar laporan..." />;
  }

  if (!enabled) {
    return (
      <ErrorState
        title="Sesi akun belum aktif"
        description="Masuk ke akunmu untuk melihat daftar laporan. Tanpa akun, pakai nomor laporan dan kode lacak di halaman cek status."
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Laporan Saya
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Status laporan judol yang kamu kirim. Laporan tanpa akun tidak muncul
          di sini; bukanya lewat nomor laporan dan kode lacak.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="min-h-11">
            <Link href="/lapor">Buat laporan baru</Link>
          </Button>
          <Button asChild variant="ghost" className="min-h-11">
            <Link href="/lapor/status">Cek laporan tanpa akun</Link>
          </Button>
        </div>
      </header>

      {query.isLoading ? (
        <LoadingState label="Memuat laporan..." rows={4} />
      ) : query.isError ? (
        <ErrorState
          title="Laporan gagal dimuat"
          description={reportingErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : reports.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" aria-hidden="true" />}
          title="Belum ada laporan"
          description="Laporan yang kamu kirim saat masuk akun akan muncul di sini beserta statusnya."
          action={
            <Button asChild variant="outline" className="min-h-11">
              <Link href="/lapor">Buat laporan baru</Link>
            </Button>
          }
        />
      ) : (
        <>
          <ul className="flex list-none flex-col gap-4">
            {reports.map((report) => (
              <li key={report.id} className="min-w-0">
                <article className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-card p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="text-base font-semibold text-foreground">
                        {report.platform}
                      </span>
                      <span className="break-words text-sm text-muted-foreground">
                        {report.targetDisplay}
                      </span>
                    </div>
                    <Badge variant="secondary">
                      {REPORT_STATUS_LABELS[report.status]}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>Dikirim {formatDateId(report.createdAt)}</span>
                    {report.evidenceCount > 0 ? (
                      <span>{report.evidenceCount} bukti</span>
                    ) : null}
                  </div>
                </article>
              </li>
            ))}
          </ul>

          {query.hasNextPage ? (
            <Button
              type="button"
              variant="outline"
              className="min-h-11 w-fit"
              disabled={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
            >
              {query.isFetchingNextPage ? "Memuat lagi…" : "Muat laporan lain"}
            </Button>
          ) : null}
        </>
      )}
    </div>
  );
}