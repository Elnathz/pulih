import Link from "next/link";
import { CalendarCheck2, CircleDashed, ShieldCheck } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDateId } from "@/lib/format";
import type { RecoverySummary } from "./constants";

interface StreakSummaryProps {
  summary: RecoverySummary;
  hideStreak?: boolean;
}

/**
 * Dual streak and transparent self-report breakdown (`PRD F03`, `TDD 5.1`,
 * `D-036` optional calm `hideStreak` display preference).
 */
export function StreakSummary({
  summary,
  hideStreak = false,
}: StreakSummaryProps) {
  if (summary.totalCheckins === 0) {
    return (
      <EmptyState
        title="Belum ada catatan check-in"
        description="Mulai isi check-in pertamamu pada tanggal hari ini atau maksimal 7 hari terakhir untuk melihat ringkasan streak dan pencapaian Nyala."
      />
    );
  }

  return (
    <section aria-label="Ringkasan dua streak Nyala" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">Laporan mandiri</Badge>
          {summary.todayProvisional ? (
            <Badge variant="outline">
              Sampai {formatDateId(summary.asOfDate)} · hari ini belum diisi
            </Badge>
          ) : (
            <Badge variant="outline">
              Diperbarui hingga {formatDateId(summary.asOfDate)}
            </Badge>
          )}
        </div>
        <span className="text-xs text-muted-foreground">
          Total tercatat: {summary.totalCheckins} hari
        </span>
      </div>

      {hideStreak ? (
        <Card>
          <CardHeader className="gap-1.5">
            <CardTitle className="text-base">
              Angka streak disembunyikan
            </CardTitle>
            <CardDescription>
              Catatan harian, kalender, dan pencapaian tetap dihitung tanpa
              tekanan angka beruntun.{" "}
              <Link
                href="/pengaturan"
                className="rounded-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Atur di Pengaturan
              </Link>
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader className="gap-1.5">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
                <span>Streak check-in</span>
              </div>
              <CardTitle className="tabular-nums-idr text-2xl">
                {summary.checkinStreak} hari
              </CardTitle>
              <CardDescription>
                Hari berturut-turut kamu mengisi check-in (termasuk lewati atau
                catatan jujur kambuh).
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="gap-1.5">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Bebas judi (laporan sendiri)</span>
              </div>
              <CardTitle className="tabular-nums-idr text-2xl">
                {summary.confirmedNoStreak} hari
              </CardTitle>
              <CardDescription>
                Hari berturut-turut berstatus tidak berjudi. Hari dilewati atau
                kosong tidak dihitung bebas judi.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      )}

      <Card>
        <CardContent className="grid grid-cols-1 gap-3 pt-5 text-sm sm:grid-cols-3">
          <div className="flex items-center justify-between rounded-md border border-border px-3 py-2 sm:flex-col sm:items-start sm:gap-1">
            <span className="text-xs text-muted-foreground">Bebas judi tercatat</span>
            <span className="tabular-nums-idr font-semibold">
              {summary.confirmedNoDays} hari
            </span>
          </div>
          <div className="flex items-center justify-between rounded-md border border-border px-3 py-2 sm:flex-col sm:items-start sm:gap-1">
            <span className="text-xs text-muted-foreground">Hari dilewati</span>
            <span className="tabular-nums-idr font-semibold">
              {summary.skippedDays} hari
            </span>
          </div>
          <div className="flex items-center justify-between rounded-md border border-border px-3 py-2 sm:flex-col sm:items-start sm:gap-1">
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <CircleDashed className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kosong / belum diisi</span>
            </span>
            <span className="tabular-nums-idr font-semibold">
              {summary.emptyDays} hari
            </span>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
