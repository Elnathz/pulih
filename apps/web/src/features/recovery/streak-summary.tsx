import type * as React from "react";
import Link from "next/link";
import { CalendarCheck2, ChevronRight, Flame, ShieldCheck } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PulihMascotFlame } from "@/components/shared/pulih-mascot-flame";
import { cn } from "@/lib/utils";
import type { RecoverySummary } from "./constants";

interface StreakSummaryProps {
  summary: RecoverySummary;
  hideStreak?: boolean;
}

const SOFT_HERO_SURFACE =
  "rounded-2xl border border-border/65 bg-card shadow-[0_14px_32px_-12px_rgba(24,71,53,0.16),0_4px_12px_-3px_rgba(24,71,53,0.07)]";

/**
 * Dual streak hero with Nyala flame mascot (`PRD F03`, `TDD 5.1`, `D-036`
 * optional calm `hideStreak` display preference).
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

  const flameLit = summary.checkinStreak > 0 || summary.confirmedNoStreak > 0;

  return (
    <section
      aria-label="Ringkasan dua streak Nyala"
      style={{ "--dash-delay": "40ms" } as React.CSSProperties}
      className={cn(
        SOFT_HERO_SURFACE,
        "dash-card-enter relative overflow-visible p-5 transition-[border-color,box-shadow] duration-200 hover:border-primary/30 hover:shadow-[0_18px_38px_-14px_rgba(24,71,53,0.2),0_6px_14px_-4px_rgba(24,71,53,0.08)] sm:p-6",
      )}
    >
      <div className="grid items-center gap-5 sm:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-4 sm:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-warm-cta">
                <Flame className="icon-flame-breathe h-3.5 w-3.5" aria-hidden="true" />
                <span>Nyala · Konsistensi harian</span>
              </span>
              {summary.todayProvisional ? (
                <span className="rounded-full bg-warm-cta px-2.5 py-0.5 text-[11px] font-semibold text-warm-cta-foreground">
                  Hari ini belum diisi
                </span>
              ) : null}
            </div>

            <span className="tabular-nums-idr rounded-full bg-secondary px-2.5 py-0.5 font-semibold text-primary">
              Total tercatat: {summary.totalCheckins} hari
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 sm:block">
            {hideStreak ? (
              <div className="flex min-w-0 flex-1 flex-col gap-1.5 rounded-xl border border-border/70 bg-background p-4 text-sm">
                <p className="font-semibold text-foreground">
                  Angka streak disembunyikan
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Catatan harian, kalender, dan pencapaian tetap dihitung tanpa
                  tekanan angka beruntun.{" "}
                  <Link
                    href="/pengaturan"
                    className="rounded-sm font-medium text-primary underline decoration-primary/45 underline-offset-4 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    Atur di Pengaturan
                  </Link>
                </p>
              </div>
            ) : (
              <div className="grid flex-1 gap-4 sm:grid-cols-2 sm:gap-5">
                <div className="flex flex-col gap-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-warm-cta">
                    <CalendarCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Streak check-in</span>
                  </div>
                  <p
                    style={{ "--pop-delay": "90ms" } as React.CSSProperties}
                    className="metric-pop font-display tabular-nums-idr text-4xl font-extrabold leading-none tracking-tight text-warm-cta sm:text-5xl"
                  >
                    {summary.checkinStreak} hari
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Hari berturut-turut mencatat kondisi, termasuk catatan jujur
                    atau lewati.
                  </p>
                </div>

                <div className="flex flex-col gap-1 border-t border-border/60 pt-3 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Bebas judi (laporan sendiri)</span>
                  </div>
                  <p
                    style={{ "--pop-delay": "150ms" } as React.CSSProperties}
                    className="metric-pop font-display tabular-nums-idr text-4xl font-extrabold leading-none tracking-tight text-primary sm:text-5xl"
                  >
                    {summary.confirmedNoStreak} hari
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Hari beruntun tanpa berjudi. Hari dilewati atau kosong tidak
                    dihitung bebas judi.
                  </p>
                </div>
              </div>
            )}

            <PulihMascotFlame
              lit={flameLit && !hideStreak}
              className="w-28 shrink-0 sm:hidden"
            />
          </div>

          {summary.todayProvisional ? (
            <a
              href="#nyala-checkin-form"
              className="inline-flex w-fit items-center gap-0.5 text-xs font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:hidden"
            >
              <span>Lanjut ke form catatan</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : null}
        </div>

        <div className="relative hidden justify-center sm:col-span-4 sm:flex sm:justify-end">
          <div
            aria-hidden="true"
            style={{
              background:
                "radial-gradient(circle, color-mix(in srgb, var(--warm-cta) 16%, transparent) 0%, transparent 70%)",
            }}
            className="pointer-events-none absolute right-6 top-1/2 h-40 w-40 -translate-y-1/2 rounded-full lg:h-48 lg:w-48"
          />
          <PulihMascotFlame
            lit={flameLit && !hideStreak}
            className="relative z-10 -my-6 w-48 transition-transform duration-300 ease-[var(--ease-pulih)] hover:rotate-1 hover:scale-[1.04] lg:-my-8 lg:w-56"
          />
        </div>
      </div>
    </section>
  );
}
