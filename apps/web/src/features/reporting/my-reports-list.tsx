"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronRight, ExternalLink, FileText } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSession } from "@/features/auth/use-session";
import { formatDateId } from "@/lib/format";
import { REPORT_CATEGORIES, REPORT_STATUS_LABELS } from "./constants";
import {
  reportingErrorMessage,
  useMyReports,
  useReportDetail,
} from "./reporting-api";

function categoryLabel(category: string): string {
  return REPORT_CATEGORIES.find((item) => item.id === category)?.label ?? category;
}

/**
 * Owner report list (`GET /reports/mine`, `@Roles('USER')`). Clicking any
 * report opens its full detail (`GET /reports/:id`) including description,
 * status, official channel, and attached evidences.
 */
export function MyReportsList() {
  const session = useSession();
  const userId = session.userId;
  const enabled = session.status === "masuk" && Boolean(userId);
  const query = useMyReports(userId);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  const detailQuery = useReportDetail(selectedId, {
    enabled: Boolean(selectedId) && enabled,
  });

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

  const detail = detailQuery.data;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Laporan Saya"
        description="Klik salah satu laporan untuk melihat deskripsi lengkap, status, dan bukti yang terlampir."
        actions={
          <>
            <Button asChild size="sm" className="min-h-11">
              <Link href="/lapor">Buat laporan baru</Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="min-h-11">
              <Link href="/lapor/status">Cek laporan tanpa akun</Link>
            </Button>
          </>
        }
      />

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
          <ul className="flex list-none flex-col gap-3">
            {reports.map((report) => (
              <li key={report.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedId(report.id)}
                  className="group flex w-full min-w-0 cursor-pointer flex-col gap-2.5 rounded-xl border border-border/80 bg-card p-5 text-left shadow-[var(--card-shadow)] transition-[border-color,background-color,box-shadow] duration-150 hover:border-primary/40 hover:bg-secondary/25 hover:shadow-[var(--card-shadow-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <div className="flex w-full flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="text-base font-semibold text-foreground group-hover:text-primary">
                        {report.platform}
                      </span>
                      <span className="break-words text-sm text-muted-foreground">
                        {report.targetDisplay}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">
                        {REPORT_STATUS_LABELS[report.status]}
                      </Badge>
                      <ChevronRight
                        className="h-4 w-4 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-primary"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                  <div className="tabular-nums-idr flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>{categoryLabel(report.category)}</span>
                    <span>Dikirim {formatDateId(report.createdAt)}</span>
                    {report.evidenceCount > 0 ? (
                      <span>{report.evidenceCount} bukti</span>
                    ) : null}
                    <span className="ml-auto font-medium text-primary">
                      Lihat detail
                    </span>
                  </div>
                </button>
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

      <Dialog
        open={Boolean(selectedId)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <div className="flex flex-col gap-1">
            <DialogTitle>Detail Laporan</DialogTitle>
            <DialogDescription>
              Rincian laporan yang tercatat di akunmu.
            </DialogDescription>
          </div>

          {detailQuery.isLoading ? (
            <LoadingState label="Memuat detail laporan..." rows={3} />
          ) : detailQuery.isError || !detail ? (
            <ErrorState
              title="Detail laporan gagal dimuat"
              description={reportingErrorMessage(detailQuery.error)}
              onRetry={() => void detailQuery.refetch()}
            />
          ) : (
            <div className="flex flex-col gap-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div className="flex flex-col gap-0.5">
                  <span className="font-semibold text-foreground">
                    {detail.platform}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {categoryLabel(detail.category)}
                  </span>
                </div>
                <Badge variant="secondary">
                  {REPORT_STATUS_LABELS[detail.status]}
                </Badge>
              </div>

              <dl className="flex flex-col gap-3">
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    Target dilaporkan
                  </dt>
                  <dd className="mt-0.5 break-words font-medium text-foreground">
                    {detail.targetDisplay}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    Deskripsi laporan
                  </dt>
                  <dd className="mt-1 whitespace-pre-line leading-relaxed text-foreground">
                    {detail.description}
                  </dd>
                </div>

                <div className="tabular-nums-idr grid grid-cols-2 gap-3 border-t border-border pt-3 text-xs">
                  <div>
                    <dt className="text-muted-foreground">Dikirim</dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {formatDateId(detail.createdAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Diperbarui</dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {formatDateId(detail.updatedAt)}
                    </dd>
                  </div>
                </div>

                {detail.officialChannel ? (
                  <div className="border-t border-border pt-3">
                    <dt className="text-xs font-medium text-muted-foreground">
                      Kanal rujukan resmi
                    </dt>
                    <dd className="mt-1 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-foreground">
                        {detail.officialChannel.name}
                      </span>
                      <a
                        href={detail.officialChannel.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-primary underline underline-offset-4 sm:min-h-9"
                      >
                        <span>Buka kanal</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </dd>
                  </div>
                ) : null}

                {detail.evidences.length > 0 ? (
                  <div className="border-t border-border pt-3">
                    <dt className="text-xs font-medium text-muted-foreground">
                      Lampiran bukti ({detail.evidences.length})
                    </dt>
                    <dd className="mt-1.5 flex flex-col gap-1.5">
                      {detail.evidences.map((ev, index) => (
                        <div
                          key={ev.id}
                          className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-2 text-xs"
                        >
                          <span className="font-medium text-foreground">
                            Bukti {index + 1} ({ev.mime})
                          </span>
                          <span className="tabular-nums-idr text-muted-foreground">
                            {Math.max(1, Math.round(ev.sizeBytes / 1024))} KB
                          </span>
                        </div>
                      ))}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
