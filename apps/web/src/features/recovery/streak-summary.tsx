import Link from "next/link";
import { CalendarCheck2, ShieldCheck } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import {
  Card,
  CardContent,
  CardHeader,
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

  const updateNote = summary.todayProvisional
    ? `Laporan mandiri sampai ${formatDateId(summary.asOfDate)} (hari ini belum diisi)`
    : `Laporan mandiri diperbarui hingga ${formatDateId(summary.asOfDate)}`;

  return (
    <section aria-label="Ringkasan dua streak Nyala">
      <Card className="border-primary bg-primary text-primary-foreground [--ring:var(--primary-foreground)]">
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-primary-foreground/80">
            <span>{updateNote}</span>
            <span className="tabular-nums-idr font-medium">
              Total tercatat: {summary.totalCheckins} hari
            </span>
          </div>

          {hideStreak ? (
            <div className="border-l-2 border-primary-foreground/40 py-1 pl-4 text-sm">
              <p className="font-semibold text-primary-foreground">
                Angka streak disembunyikan
              </p>
              <p className="mt-1 text-xs leading-relaxed text-primary-foreground/80">
                Catatan harian, kalender, dan pencapaian tetap dihitung tanpa
                tekanan angka beruntun.{" "}
                <Link
                  href="/pengaturan"
                  className="rounded-sm font-medium text-primary-foreground underline decoration-primary-foreground/50 underline-offset-4 hover:decoration-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Atur di Pengaturan
                </Link>
              </p>
            </div>
          ) : (
            <div className="grid gap-5 pt-1 sm:grid-cols-2 sm:divide-x sm:divide-primary-foreground/20">
              <div className="flex flex-col gap-1.5">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-primary-foreground/80">
                  <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
                  <span>Streak check-in</span>
                </div>
                <p className="font-display tabular-nums-idr text-4xl font-bold tracking-tight">
                  {summary.checkinStreak} hari
                </p>
                <p className="text-xs leading-relaxed text-primary-foreground/75">
                  Hari berturut-turut mengisi check-in (termasuk lewati atau
                  catatan jujur kambuh).
                </p>
              </div>

              <div className="flex flex-col gap-1.5 sm:pl-6">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-primary-foreground/80">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Bebas judi (laporan sendiri)</span>
                </div>
                <p className="font-display tabular-nums-idr text-4xl font-bold tracking-tight">
                  {summary.confirmedNoStreak} hari
                </p>
                <p className="text-xs leading-relaxed text-primary-foreground/75">
                  Hari berturut-turut berstatus tidak berjudi. Hari dilewati
                  atau kosong tidak dihitung bebas judi.
                </p>
              </div>
            </div>
          )}
        </CardHeader>

        <CardContent className="grid grid-cols-1 gap-4 border-t border-primary-foreground/15 pt-4 text-sm sm:grid-cols-3 sm:divide-x sm:divide-primary-foreground/15">
          <div className="flex items-baseline justify-between gap-2 sm:flex-col sm:gap-0.5">
            <span className="text-xs text-primary-foreground/75">
              Bebas judi tercatat
            </span>
            <span className="font-display tabular-nums-idr text-lg font-semibold">
              {summary.confirmedNoDays} hari
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2 sm:flex-col sm:gap-0.5 sm:pl-4">
            <span className="text-xs text-primary-foreground/75">
              Hari dilewati
            </span>
            <span className="font-display tabular-nums-idr text-lg font-semibold">
              {summary.skippedDays} hari
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2 sm:flex-col sm:gap-0.5 sm:pl-4">
            <span className="text-xs text-primary-foreground/75">
              Hari kosong
            </span>
            <span className="font-display tabular-nums-idr text-lg font-semibold">
              {summary.emptyDays} hari
            </span>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
