"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  CalendarCheck2,
  Check,
  CircleDot,
  Clock,
  Lock,
  Minus,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type {
  Debt,
  FinanceSummary,
  FinancialGoal,
} from "@/features/finance/constants";
import {
  deliverableLabel,
  formatDeadline,
  formatDuration,
  type KaryaJob,
} from "@/features/karya/constants";
import { KARYA_DELIVERABLE_COVERS } from "@/features/karya/job-card";
import {
  shiftIsoDate,
  type CheckinEntry,
} from "@/features/recovery/constants";
import { formatIdr } from "@/lib/format";
import { formatGamblingStatusLabel } from "@/lib/recovery-labels";
import { cn } from "@/lib/utils";
import type {
  DashboardFinance,
  DashboardKarya,
  DashboardRecovery,
} from "./constants";

const DAY_SHORT_FORMATTER = new Intl.DateTimeFormat("id-ID", {
  weekday: "short",
  timeZone: "UTC",
});

function formatDayShort(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return "";
  return DAY_SHORT_FORMATTER.format(parsed).replace(".", "");
}

function sumBigIntStrings(values: ReadonlyArray<string | null | undefined>): string {
  let total = BigInt(0);
  for (const raw of values) {
    if (typeof raw === "string" && /^\d+$/.test(raw.trim())) {
      total += BigInt(raw.trim());
    }
  }
  return total.toString();
}

function sumActiveDebtPrincipal(debts: readonly Debt[] | undefined): string | null {
  if (!Array.isArray(debts)) return null;
  return sumBigIntStrings(debts.map((debt) => debt?.remainingPrincipalIdr));
}

function sumGoalsAllocated(
  goals: readonly FinancialGoal[] | undefined,
): { count: number; totalIdr: string } | null {
  if (!Array.isArray(goals)) return null;
  return {
    count: goals.length,
    totalIdr: sumBigIntStrings(goals.map((goal) => goal?.allocatedIdr)),
  };
}

export function getGreetingByTimezone(timeZone?: string | null): string {
  try {
    const hourText = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hour12: false,
      timeZone: timeZone || "Asia/Jakarta",
    }).format(new Date());
    const hour = Number(hourText);
    if (hour >= 4 && hour < 11) return "Selamat pagi";
    if (hour >= 11 && hour < 15) return "Selamat siang";
    if (hour >= 15 && hour < 18) return "Selamat sore";
    return "Selamat malam";
  } catch {
    return "Selamat datang";
  }
}

interface NyalaHeroCardProps {
  recovery: DashboardRecovery;
  checkins?: readonly CheckinEntry[];
}

/**
 * Forest Green hero card combining dual streak counters, a 7-day check-in strip
 * from `GET /recovery/checkins`, and milestone progress (`PRD F03`, `F10`).
 */
export function NyalaHeroCard({ recovery, checkins }: NyalaHeroCardProps) {
  const checkinMap = new Map<string, CheckinEntry>();
  if (Array.isArray(checkins)) {
    for (const entry of checkins) {
      if (entry && typeof entry.localDate === "string") {
        checkinMap.set(entry.localDate, entry);
      }
    }
  }

  const weekDates = [-6, -5, -4, -3, -2, -1, 0].map((offset) =>
    shiftIsoDate(recovery.localToday, offset),
  );

  const confirmedRatio =
    recovery.totalCheckins > 0
      ? Math.min(1, recovery.confirmedNoDays / recovery.totalCheckins)
      : 0;
  const latestMilestone =
    recovery.milestones.length > 0
      ? recovery.milestones[recovery.milestones.length - 1]
      : null;

  return (
    <Card className="flex h-full flex-col justify-between border-primary bg-primary text-primary-foreground [--ring:var(--primary-foreground)] md:col-span-7">
      <CardHeader className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-primary-foreground/85">
            <span className="flex size-7 items-center justify-center rounded-md bg-primary-foreground/15 text-primary-foreground">
              <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>Nyala — Konsistensi Harian</span>
          </span>
          <span className="rounded-sm bg-primary-foreground/12 px-2.5 py-1 text-xs font-medium text-primary-foreground/90">
            Hari ini: {formatGamblingStatusLabel(recovery.todayStatus)}
          </span>
        </div>

        {recovery.hideStreak ? (
          <div className="border-l-2 border-primary-foreground/40 py-1 pl-4 text-sm">
            <p className="font-medium text-primary-foreground">
              Angka streak disembunyikan
            </p>
            <p className="mt-1 text-xs leading-relaxed text-primary-foreground/80">
              Catatan harian tetap dihitung.{" "}
              <Link
                href="/pengaturan"
                className="rounded-sm font-medium text-primary-foreground underline decoration-primary-foreground/50 underline-offset-4 hover:decoration-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Atur di Pengaturan
              </Link>
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 pt-1 sm:gap-4 sm:divide-x sm:divide-primary-foreground/20">
            <div className="flex flex-col gap-1 rounded-lg bg-primary-foreground/10 p-3 sm:rounded-none sm:bg-transparent sm:p-0">
              <p className="text-[11px] font-medium text-primary-foreground/75 sm:text-xs">
                Streak check-in
              </p>
              <p className="font-display tabular-nums-idr text-2xl font-bold tracking-tight text-primary-foreground sm:text-4xl">
                {recovery.checkinStreak}{" "}
                <span className="text-sm font-medium text-primary-foreground/75 sm:text-base">
                  hari
                </span>
              </p>
            </div>
            <div className="flex flex-col gap-1 rounded-lg bg-primary-foreground/10 p-3 sm:rounded-none sm:bg-transparent sm:p-0 sm:pl-5">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-primary-foreground/75 sm:text-xs">
                <ShieldCheck
                  className="h-3.5 w-3.5 shrink-0 text-primary-foreground/90"
                  aria-hidden="true"
                />
                <span className="truncate">Bebas judi (laporan sendiri)</span>
              </p>
              <p className="font-display tabular-nums-idr text-2xl font-bold tracking-tight text-primary-foreground sm:text-4xl">
                {recovery.confirmedNoStreak}{" "}
                <span className="text-sm font-medium text-primary-foreground/75 sm:text-base">
                  hari
                </span>
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2 pt-1">
          <ul
            aria-label="Riwayat check-in 7 hari terakhir"
            className="grid grid-cols-7 gap-1 sm:gap-1.5"
          >
            {weekDates.map((iso) => {
              const entry = checkinMap.get(iso);
              const isToday = iso === recovery.localToday;
              const status = entry?.gamblingStatus ?? null;
              const isClean = status === "NO";
              const isRelapse = status === "YES";
              const isSkip = status === "SKIP";
              return (
                <li
                  key={iso}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 rounded-lg border py-1.5 text-center transition-colors",
                    isClean
                      ? "border-secondary bg-secondary text-primary shadow-xs"
                      : isRelapse
                        ? "border-warm-cta-foreground/25 bg-warm-cta text-warm-cta-foreground shadow-xs"
                        : isSkip
                          ? "border-primary-foreground/30 bg-primary-foreground/14 text-primary-foreground/85"
                          : "border-dashed border-primary-foreground/25 bg-transparent text-primary-foreground/50",
                    isToday
                      ? "ring-2 ring-primary-foreground ring-offset-2 ring-offset-primary"
                      : null,
                  )}
                >
                  <span
                    className={cn(
                      "text-[10px] font-medium",
                      isClean
                        ? "text-primary/75"
                        : isRelapse
                          ? "text-warm-cta-foreground/85"
                          : isSkip
                            ? "text-primary-foreground/75"
                            : "text-primary-foreground/50",
                    )}
                  >
                    {formatDayShort(iso)}
                  </span>
                  <span
                    className={cn(
                      "tabular-nums-idr text-xs font-bold",
                      isClean
                        ? "text-primary"
                        : isRelapse
                          ? "text-warm-cta-foreground"
                          : isSkip
                            ? "text-primary-foreground"
                            : "text-primary-foreground/60",
                    )}
                  >
                    {iso.slice(8, 10)}
                  </span>
                  <span
                    aria-label={
                      isClean
                        ? "Bebas judi"
                        : isRelapse
                          ? "Kambuh tercatat"
                          : isSkip
                            ? "Dilewati"
                            : "Belum diisi"
                    }
                    className="flex h-4 items-center justify-center"
                  >
                    {isClean ? (
                      <span className="flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
                      </span>
                    ) : isRelapse ? (
                      <CircleDot
                        className="h-3.5 w-3.5 text-warm-cta-foreground"
                        aria-hidden="true"
                      />
                    ) : isSkip ? (
                      <Minus
                        className="h-3.5 w-3.5 text-primary-foreground/80"
                        aria-hidden="true"
                      />
                    ) : (
                      <span className="h-0.5 w-2.5 rounded-full bg-primary-foreground/30" />
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
          <div
            aria-hidden="true"
            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-primary-foreground/80"
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block size-2.5 rounded-xs bg-secondary" />
              Bebas judi
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block size-2.5 rounded-xs bg-warm-cta ring-1 ring-primary-foreground/40" />
              Berjudi (tercatat)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block size-2.5 rounded-xs bg-primary-foreground/20" />
              Dilewati
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block size-2.5 rounded-xs border border-dashed border-primary-foreground/50" />
              Belum diisi
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-primary-foreground/80">
            <span>
              {latestMilestone
                ? `Pencapaian terbaru: ${latestMilestone.label}`
                : "Isi hari pertamamu untuk membuka pencapaian"}
            </span>
            <span className="tabular-nums-idr font-medium">
              {recovery.totalCheckins > 0
                ? `${Math.round(confirmedRatio * 100)}% bebas judi`
                : "Belum ada catatan"}
            </span>
          </div>
          <div
            aria-hidden="true"
            className="h-1.5 w-full overflow-hidden rounded-full bg-primary-foreground/20"
          >
            <div
              className="h-full w-full origin-left rounded-full bg-primary-foreground transition-transform duration-500 ease-[var(--ease-pulih)]"
              style={{
                transform: `scaleX(${recovery.totalCheckins > 0 ? Math.max(0.06, confirmedRatio) : 0})`,
              }}
            />
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-3.5 border-t border-primary-foreground/15 pt-4 text-xs text-primary-foreground/80 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-x-3.5 gap-y-1 tabular-nums-idr sm:gap-x-4">
          <span>Total check-in: {recovery.totalCheckins}</span>
          <span>Bebas judi: {recovery.confirmedNoDays}</span>
          <span>Lewati: {recovery.skippedDays}</span>
          <span>Kosong: {recovery.emptyDays}</span>
          <span>Milestone: {recovery.milestones.length}</span>
        </div>
        <Button
          asChild
          size="sm"
          className="min-h-11 w-full bg-primary-foreground text-primary hover:bg-primary-foreground/90 sm:w-auto"
        >
          <Link href="/check-in">Isi Check-in Hari Ini</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

interface FinanceSnapshotCardProps {
  finance: DashboardFinance;
  summary?: FinanceSummary;
  debts?: readonly Debt[];
  goals?: readonly FinancialGoal[];
  isLoading?: boolean;
}

/**
 * Manual-ledger finance snapshot (`PRD F05`). Displays live Rupiah figures from
 * `/finance/*` when the endpoints respond, and preserves honest unavailable copy
 * without synthetic `Rp 0` placeholders when disabled or unmocked.
 */
export function FinanceSnapshotCard({
  finance,
  summary,
  debts,
  goals,
  isLoading = false,
}: FinanceSnapshotCardProps) {
  const validSummary =
    summary && typeof summary.totalIncomeIdr === "string" ? summary : null;
  const activeDebtIdr = sumActiveDebtPrincipal(debts);
  const liveGoals = sumGoalsAllocated(goals);
  const isLive =
    finance.available ||
    validSummary !== null ||
    activeDebtIdr !== null ||
    liveGoals !== null;

  const goalsCount =
    finance.available && finance.goalsCount !== null
      ? finance.goalsCount
      : (liveGoals?.count ?? 0);
  const goalsTotalIdr =
    finance.available && finance.actualGoalsTotalIdr !== null
      ? finance.actualGoalsTotalIdr
      : (liveGoals?.totalIdr ?? null);

  return (
    <Card className="flex h-full flex-col justify-between">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3 sm:gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary text-primary">
            <Wallet className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <CardTitle className="text-base font-semibold leading-snug">
              Keuangan — Ringkasan Bulan Ini
            </CardTitle>
          </div>
        </div>
        {!isLive ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-sm bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
            <Lock className="h-3 w-3" aria-hidden="true" />
            <span>Belum tersedia</span>
          </span>
        ) : (
          <Link
            href="/keuangan"
            className="text-xs font-semibold text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Buka Keuangan
          </Link>
        )}
      </CardHeader>

      <CardContent className="flex flex-col gap-4 pt-0">
        {!isLive ? (
          <p className="border-t border-border pt-3 text-sm text-muted-foreground">
            {isLoading
              ? "Memuat ringkasan keuangan..."
              : "Catatan Keuangan belum aktif. Buku catatan pemasukan, pokok utang, dan tujuan menabung manual akan tampil otomatis di sini."}
          </p>
        ) : (
          <>
            <dl className="divide-y divide-border border-y border-border">
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-sm text-muted-foreground">
                  Pemasukan tercatat bulan ini
                </dt>
                <dd className="font-display tabular-nums-idr text-base font-semibold text-primary">
                  {validSummary ? formatIdr(validSummary.totalIncomeIdr) : "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-sm text-muted-foreground">
                  Sisa kewajiban pokok aktif
                </dt>
                <dd className="font-display tabular-nums-idr text-base font-semibold text-foreground">
                  {activeDebtIdr !== null ? formatIdr(activeDebtIdr) : "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-sm text-muted-foreground">
                  Alokasi tujuan menabung ({goalsCount} tujuan)
                </dt>
                <dd className="font-display tabular-nums-idr text-base font-semibold text-foreground">
                  {goalsTotalIdr !== null ? formatIdr(goalsTotalIdr) : "—"}
                </dd>
              </div>
            </dl>

            <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
              <Button asChild size="sm" className="min-h-11 w-full sm:w-auto">
                <Link href="/keuangan">Catat Transaksi</Link>
              </Button>
              <Button asChild size="sm" variant="outline" className="min-h-11 w-full sm:w-auto">
                <Link href="/keuangan">Kelola Utang &amp; Tujuan</Link>
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

interface KaryaPreviewSectionProps {
  karya: DashboardKarya;
  jobs?: readonly KaryaJob[];
  hasLiveJobs?: boolean;
  isLoadingJobs?: boolean;
}

/**
 * Full-width Karya preview row (`PRD F04`): surfaces up to 3 open tasks from
 * `GET /karya/jobs` cleanly without synthetic figures or per-card clutter.
 */
export function KaryaPreviewSection({
  karya,
  jobs,
  hasLiveJobs = false,
  isLoadingJobs = false,
}: KaryaPreviewSectionProps) {
  const visibleJobs = Array.isArray(jobs)
    ? jobs.filter((job) => job && typeof job.id === "string").slice(0, 3)
    : [];
  const isLive = karya.available || hasLiveJobs;

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary text-primary">
            <Briefcase className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-base font-semibold">
              Pekerjaan Sah Terverifikasi (Karya)
            </CardTitle>
            {karya.available && karya.confirmedIncomeIdr !== null ? (
              <span className="inline-flex items-center gap-1 rounded-sm bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                <span>Pendapatan terkonfirmasi:</span>
                <span className="tabular-nums-idr font-semibold">
                  {formatIdr(karya.confirmedIncomeIdr)}
                </span>
              </span>
            ) : !isLive ? (
              <span className="inline-flex items-center gap-1 rounded-sm bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span>Belum tersedia</span>
              </span>
            ) : hasLiveJobs ? (
              <span className="tabular-nums-idr rounded-sm bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                {visibleJobs.length > 0
                  ? `${visibleJobs.length} tugas terbuka`
                  : "Terbuka"}
              </span>
            ) : null}
          </div>
        </div>

        {isLive ? (
          <Button asChild size="sm" variant="outline" className="min-h-11 w-full sm:w-fit">
            <Link href="/karya">Lihat Semua Tugas</Link>
          </Button>
        ) : null}
      </CardHeader>

      <CardContent className="pt-0">
        {isLoadingJobs && !isLive ? (
          <p className="border-t border-border pt-4 text-sm text-muted-foreground">
            Memuat daftar pekerjaan terbuka…
          </p>
        ) : !isLive ? (
          <p className="border-t border-border pt-3 text-sm text-muted-foreground">
            Modul Karya belum aktif. Pekerjaan sah terverifikasi dan ringkasan
            pendapatan akan tampil otomatis di sini.
          </p>
        ) : isLoadingJobs ? (
          <p className="border-t border-border pt-4 text-sm text-muted-foreground">
            Memuat daftar pekerjaan terbuka…
          </p>
        ) : visibleJobs.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-sm text-muted-foreground">
              Belum ada pekerjaan terbuka saat ini.{" "}
              {karya.activeAssignmentsCount ?? 0} tugas sedang berjalan.
            </p>
            <Button asChild size="sm" variant="outline" className="min-h-11">
              <Link href="/karya">Buka Karya</Link>
            </Button>
          </div>
        ) : visibleJobs.length === 1 ? (
          (() => {
            const job = visibleJobs[0]!;
            const coverSrc =
              KARYA_DELIVERABLE_COVERS[job.deliverableType] ??
              "/illustrations/karya-cover-text.jpg";
            return (
              <div className="border-t border-border pt-4">
                <Link
                  href={`/karya/${job.id}`}
                  className="group flex flex-col overflow-hidden rounded-lg border border-border bg-muted/20 transition-[border-color,background-color] duration-150 hover:border-primary/40 hover:bg-secondary/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:flex-row"
                >
                  <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-secondary sm:aspect-auto sm:w-60">
                    <Image
                      src={coverSrc}
                      alt=""
                      fill
                      sizes="(min-width: 640px) 240px, 100vw"
                      className="object-cover transition-transform duration-500 ease-[var(--ease-pulih)] group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-4 sm:p-5">
                    <div className="flex flex-col gap-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span className="font-semibold text-primary">
                          {job.deliverableType
                            ? `${deliverableLabel(job.deliverableType)} · `
                            : ""}
                          Sisa {job.remainingSlots}/{job.quota} kuota
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {typeof job.estimatedMinutes === "number"
                            ? `${formatDuration(job.estimatedMinutes)} · `
                            : ""}
                          Tenggat {formatDeadline(job.deadlineAt)}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold leading-snug text-foreground group-hover:text-primary">
                        {job.title}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {job.partner.displayName}
                      </p>
                      {job.description ? (
                        <p className="line-clamp-2 text-sm text-muted-foreground">
                          {job.description}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-3">
                      <span className="font-display tabular-nums-idr text-lg font-bold text-primary">
                        {formatIdr(job.rewardIdr)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground group-hover:text-primary">
                        <span>Detail pekerjaan</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </div>
                </Link>
              </div>
            );
          })()
        ) : (
          <ul
            className={cn(
              "grid list-none grid-cols-1 gap-4 border-t border-border pt-4",
              visibleJobs.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3",
            )}
          >
            {visibleJobs.map((job) => (
              <li key={job.id} className="min-w-0">
                <Link
                  href={`/karya/${job.id}`}
                  className="group flex h-full flex-col justify-between gap-3 rounded-lg border border-border bg-muted/25 p-4 transition-[border-color,background-color] duration-150 hover:border-primary/40 hover:bg-secondary/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="font-medium text-primary">
                        Sisa {job.remainingSlots}/{job.quota} kuota
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {formatDeadline(job.deadlineAt)}
                      </span>
                    </div>
                    <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-foreground group-hover:text-primary">
                      {job.title}
                    </h3>
                    <p className="truncate text-xs text-muted-foreground">
                      {job.partner.displayName}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2.5">
                    <span className="font-display tabular-nums-idr text-base font-bold text-primary">
                      {formatIdr(job.rewardIdr)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground group-hover:text-primary">
                      <span>Detail</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
