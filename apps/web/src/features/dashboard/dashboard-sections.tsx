"use client";

import type * as React from "react";
import Link from "next/link";
import {
  Briefcase,
  CalendarCheck2,
  Check,
  ChevronRight,
  CircleDot,
  Clock,
  Compass,
  Flame,
  Lock,
  Minus,
  ShieldCheck,
  Stethoscope,
  Wallet,
} from "lucide-react";
import { PulihMascotCalm } from "@/components/shared/pulih-mascot-calm";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type {
  Debt,
  FinanceSummary,
  FinancialGoal,
} from "@/features/finance/constants";
import {
  deliverableLabel,
  formatDeadline,
  formatDuration,
  partnerOrganizationName,
  type KaryaJob,
} from "@/features/karya/constants";
import { JobCover } from "@/features/karya/job-cover";
import {
  shiftIsoDate,
  type CheckinEntry,
} from "@/features/recovery/constants";
import { formatIdr } from "@/lib/format";
import {
  formatGamblingStatusLabel,
  formatTriggerLabel,
} from "@/lib/recovery-labels";
import { cn } from "@/lib/utils";
import type {
  DashboardFinance,
  DashboardJeda,
  DashboardKarya,
  DashboardRecovery,
  DashboardTriggerPattern,
} from "./constants";

const DAY_SHORT_FORMATTER = new Intl.DateTimeFormat("id-ID", {
  weekday: "short",
  timeZone: "UTC",
});

const SOFT_CARD_SURFACE =
  "rounded-2xl border border-border/65 bg-card shadow-[0_14px_32px_-12px_rgba(24,71,53,0.16),0_4px_12px_-3px_rgba(24,71,53,0.07)]";

const INTERACTIVE_CARD_SURFACE =
  "rounded-2xl border border-border/65 bg-card shadow-[0_14px_32px_-12px_rgba(24,71,53,0.16),0_4px_12px_-3px_rgba(24,71,53,0.07)] transition-[border-color,box-shadow,transform] duration-200 ease-[var(--ease-pulih)] hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-[0_20px_40px_-14px_rgba(24,71,53,0.22),0_6px_14px_-4px_rgba(24,71,53,0.1)]";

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
  greetingTitle: string;
  recovery: DashboardRecovery;
  checkins?: readonly CheckinEntry[];
  consultationAvailable: boolean;
  consultationStatus: string;
}

export function NyalaHeroCard({
  greetingTitle,
  recovery,
  checkins,
  consultationAvailable,
  consultationStatus,
}: NyalaHeroCardProps) {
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

  const latestMilestone =
    recovery.milestones.length > 0
      ? recovery.milestones[recovery.milestones.length - 1]
      : null;

  const quickLinks = [
    {
      label: "Check-in Nyala",
      href: "/check-in",
      icon: CalendarCheck2,
      iconTint: "bg-secondary text-primary",
      status: null,
    },
    {
      label: "Keuangan",
      href: "/keuangan",
      icon: Wallet,
      iconTint: "bg-warm-cta/12 text-warm-cta",
      status: null,
    },
    {
      label: "Jelajah Karya",
      href: "/karya",
      icon: Briefcase,
      iconTint: "bg-secondary text-primary",
      status: null,
    },
    {
      label: "Konsultasi",
      href: "/konsultasi",
      icon: Stethoscope,
      iconTint: "bg-muted text-foreground",
      status: consultationStatus,
    },
  ] as const;

  return (
    <section
      aria-label="Sapaan dan ringkasan Nyala"
      style={{ "--dash-delay": "40ms" } as React.CSSProperties}
      className={cn(
        SOFT_CARD_SURFACE,
        "dash-card-enter relative flex flex-col gap-5 overflow-visible p-5 transition-[border-color,box-shadow] duration-200 hover:border-primary/30 hover:shadow-[0_18px_38px_-14px_rgba(24,71,53,0.2),0_6px_14px_-4px_rgba(24,71,53,0.08)] sm:p-6 lg:h-full lg:justify-between",
      )}
    >
      <div className="grid items-center gap-4 sm:grid-cols-12 sm:gap-5">
        <div className="flex min-w-0 flex-col gap-3.5 sm:col-span-7">
          <div className="flex items-start justify-between gap-3 sm:block">
            <div className="flex min-w-0 flex-col gap-1.5">
              <h1 className="font-display text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-[1.875rem]">
                {greetingTitle}
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Status Nyala hari ini:{" "}
                <span className="font-semibold text-foreground">
                  {formatGamblingStatusLabel(recovery.todayStatus)}
                </span>
                .
              </p>
            </div>
            <PulihMascotCalm className="w-24 shrink-0 sm:hidden" />
          </div>

          <nav
            aria-label="Pintasan cepat ruang kerja"
            className="grid grid-cols-2 gap-x-4 gap-y-2 pt-0.5"
          >
            {quickLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group inline-flex min-h-11 items-center gap-2.5 rounded-xl text-xs font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-9 sm:text-sm"
                >
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full transition-transform duration-150 group-hover:scale-105",
                      item.iconTint,
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium group-hover:underline group-hover:decoration-primary/40 group-hover:underline-offset-4">
                      {item.label}
                    </span>
                    {item.status ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-normal text-muted-foreground">
                        {!consultationAvailable ? (
                          <Lock className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                        ) : null}
                        <span className="truncate">{item.status}</span>
                      </span>
                    ) : null}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="relative hidden justify-center sm:col-span-5 sm:flex sm:justify-end">
          <div
            aria-hidden="true"
            className="flame-glow pointer-events-none absolute right-4 top-1/2 h-36 w-36 -translate-y-1/2 rounded-full bg-secondary/85 blur-2xl lg:h-44 lg:w-44"
          />
          <PulihMascotCalm className="relative z-10 -mb-3 -mt-10 w-52 transition-transform duration-300 ease-[var(--ease-pulih)] hover:-rotate-1 hover:scale-[1.03] lg:-mb-4 lg:-mt-14 lg:w-60" />
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-border/60 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-semibold text-primary">
              Riwayat Nyala 7 hari terakhir
            </span>
            <span className="hidden items-center gap-2 text-[11px] text-muted-foreground sm:inline-flex">
              <span className="inline-flex items-center gap-1">
                <span className="size-2.5 rounded-full bg-primary" aria-hidden="true" />
                Bebas judi
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="size-2.5 rounded-full bg-warm-cta" aria-hidden="true" />
                Tercatat
              </span>
            </span>
          </div>
          <span className="text-muted-foreground">
            {latestMilestone
              ? `Pencapaian terbaru: ${latestMilestone.label}`
              : "Isi check-in pertama untuk membuka pencapaian"}
          </span>
        </div>

        <ul
          aria-label="Riwayat check-in 7 hari terakhir"
          className="grid grid-cols-7 gap-1.5 sm:gap-2"
        >
          {weekDates.map((iso, index) => {
            const entry = checkinMap.get(iso);
            const isToday = iso === recovery.localToday;
            const status = entry?.gamblingStatus ?? null;
            const isClean = status === "NO";
            const isRelapse = status === "YES";
            const isSkip = status === "SKIP";
            return (
              <li
                key={iso}
                aria-current={isToday ? "date" : undefined}
                style={{ "--day-delay": `${90 + index * 38}ms` } as React.CSSProperties}
                className={cn(
                  "day-pop flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl border px-0.5 py-2.5 text-center transition-[transform,box-shadow,border-color,background-color] duration-200 ease-[var(--ease-pulih)] hover:-translate-y-1 hover:scale-[1.02] sm:gap-1.5 sm:px-1",
                  isClean
                    ? "border-primary bg-primary text-primary-foreground shadow-[0_10px_20px_-10px_rgba(24,71,53,0.55)]"
                    : isRelapse
                      ? "border-warm-cta bg-warm-cta text-warm-cta-foreground shadow-[0_10px_20px_-10px_rgba(142,74,31,0.5)]"
                      : isSkip
                        ? "border-border bg-muted text-foreground"
                        : isToday
                          ? "border-primary bg-secondary text-primary shadow-[0_8px_18px_-10px_rgba(24,71,53,0.28)]"
                          : "border-border bg-background text-foreground",
                  isToday &&
                    (isRelapse
                      ? "ring-2 ring-warm-cta ring-offset-2 ring-offset-card"
                      : "ring-2 ring-primary ring-offset-2 ring-offset-card"),
                )}
              >
                <span
                  className={cn(
                    "text-[10px] font-medium",
                    isClean
                      ? "text-primary-foreground/85"
                      : isRelapse
                        ? "text-warm-cta-foreground/85"
                        : isToday
                          ? "font-semibold text-primary"
                          : "text-muted-foreground",
                  )}
                >
                  {formatDayShort(iso)}
                </span>
                <span
                  className={cn(
                    "tabular-nums-idr text-xs font-bold",
                    isClean
                      ? "text-primary-foreground"
                      : isRelapse
                        ? "text-warm-cta-foreground"
                        : isToday
                          ? "text-primary"
                          : "text-foreground",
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
                  className="flex h-5 items-center justify-center"
                >
                  {isClean ? (
                    <span className="flex size-5 items-center justify-center rounded-full bg-primary-foreground/20 text-primary-foreground">
                      <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                    </span>
                  ) : isRelapse ? (
                    <span className="flex size-5 items-center justify-center rounded-full bg-warm-cta-foreground/20 text-warm-cta-foreground">
                      <CircleDot
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                    </span>
                  ) : isSkip ? (
                    <span className="flex size-5 items-center justify-center rounded-full bg-card text-foreground shadow-[0_1px_2px_rgba(24,71,53,0.1)]">
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  ) : (
                    <span
                      className={cn(
                        "size-2 rounded-full border",
                        isToday
                          ? "border-primary bg-primary"
                          : "border-border bg-card",
                      )}
                    />
                  )}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-xs tabular-nums-idr text-muted-foreground">
          <div className="flex flex-wrap gap-1.5">
            <span className="rounded-lg bg-muted px-2.5 py-0.5 font-medium text-foreground">
              Total check-in: {recovery.totalCheckins}
            </span>
            <span className="rounded-lg bg-secondary px-2.5 py-0.5 font-semibold text-primary">
              Bebas judi: {recovery.confirmedNoDays}
            </span>
            <span className="rounded-lg bg-muted px-2.5 py-0.5 text-muted-foreground">
              Lewati: {recovery.skippedDays}
            </span>
            <span className="rounded-lg bg-muted px-2.5 py-0.5 text-muted-foreground">
              Kosong: {recovery.emptyDays}
            </span>
            <span className="rounded-lg bg-muted px-2.5 py-0.5 font-medium text-foreground">
              Milestone: {recovery.milestones.length}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

interface HighlightMetricsRowProps {
  recovery: DashboardRecovery;
  finance: DashboardFinance;
  summary?: FinanceSummary;
  debts?: readonly Debt[];
  goals?: readonly FinancialGoal[];
  isLoadingFinance?: boolean;
  triggerPattern: DashboardTriggerPattern;
  jeda: DashboardJeda;
  windowDays: number;
}

export function HighlightMetricsRow({
  recovery,
  finance,
  summary,
  debts,
  goals,
  isLoadingFinance = false,
  triggerPattern,
  jeda,
  windowDays,
}: HighlightMetricsRowProps) {
  const confirmedRatio =
    recovery.totalCheckins > 0
      ? Math.round((recovery.confirmedNoDays / recovery.totalCheckins) * 100)
      : null;

  const validSummary =
    summary && typeof summary.totalIncomeIdr === "string" ? summary : null;
  const activeDebtIdr = sumActiveDebtPrincipal(debts);
  const liveGoals = sumGoalsAllocated(goals);
  const isFinanceLive =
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

  const maxTriggerCount = triggerPattern.topTriggers.reduce(
    (highest, item) => Math.max(highest, item.count),
    0,
  );
  const triggerProgress =
    triggerPattern.minRequired > 0
      ? Math.min(1, triggerPattern.sampleSize / triggerPattern.minRequired)
      : 0;

  return (
    <section
      aria-label="Sorotan Nyala, Keuangan, dan Pemicu"
      className="grid grid-cols-2 gap-3.5 sm:gap-4 xl:grid-cols-4 xl:gap-5"
    >
      {/* Card 1: Highlight NYALA — Streak check-in */}
      <article
        style={{ "--dash-delay": "120ms" } as React.CSSProperties}
        className={cn(
          INTERACTIVE_CARD_SURFACE,
          "dash-card-enter group flex flex-col justify-between gap-4 p-4 sm:p-5",
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-primary transition-transform duration-200 group-hover:scale-105">
            <Flame className="icon-flame-breathe h-5 w-5" aria-hidden="true" />
          </span>
          <Link
            href="/check-in"
            className="text-xs font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Nyala
          </Link>
        </div>

        {recovery.hideStreak ? (
          <div className="flex flex-col gap-1">
            <p className="text-xs text-muted-foreground">Streak check-in</p>
            <p className="text-sm font-semibold text-foreground">
              Angka streak disembunyikan
            </p>
            <Link
              href="/pengaturan"
              className="mt-0.5 text-xs font-medium text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Atur di Pengaturan
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <p className="text-xs text-muted-foreground">Streak check-in</p>
            <p
              style={{ "--pop-delay": "150ms" } as React.CSSProperties}
              className="metric-pop font-display tabular-nums-idr text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
            >
              {recovery.checkinStreak} hari
            </p>
            <p className="text-xs text-muted-foreground">
              Konsistensi catatan harian
            </p>
          </div>
        )}
      </article>

      {/* Card 2: Highlight NYALA — Bebas judi */}
      <article
        style={{ "--dash-delay": "175ms" } as React.CSSProperties}
        className={cn(
          INTERACTIVE_CARD_SURFACE,
          "dash-card-enter group flex flex-col justify-between gap-4 p-4 sm:p-5",
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-primary transition-transform duration-200 group-hover:scale-105">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="tabular-nums-idr text-xs font-semibold text-primary">
            {confirmedRatio !== null ? `${confirmedRatio}%` : "Baru mulai"}
          </span>
        </div>

        {recovery.hideStreak ? (
          <div className="flex flex-col gap-1">
            <p className="text-xs text-muted-foreground">
              Bebas judi (laporan sendiri)
            </p>
            <p className="text-sm font-semibold text-foreground">
              Mode tenang aktif
            </p>
            <p className="text-xs text-muted-foreground">
              Milestone tersimpan permanen
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <p className="text-xs text-muted-foreground">
              Bebas judi (laporan sendiri)
            </p>
            <p
              style={{ "--pop-delay": "210ms" } as React.CSSProperties}
              className="metric-pop font-display tabular-nums-idr text-2xl font-bold tracking-tight text-primary sm:text-3xl"
            >
              {recovery.confirmedNoStreak} hari
            </p>
            <p className="text-xs text-muted-foreground">
              Beruntun tanpa berjudi
            </p>
          </div>
        )}
      </article>

      {/* Card 3: Keuangan bulan ini */}
      <article
        style={{ "--dash-delay": "230ms" } as React.CSSProperties}
        className={cn(
          INTERACTIVE_CARD_SURFACE,
          "dash-card-enter group col-span-2 flex flex-col justify-between gap-4 p-4 sm:col-span-1 sm:p-5",
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="flex size-10 items-center justify-center rounded-xl bg-warm-cta/12 text-warm-cta transition-transform duration-200 group-hover:scale-105">
            <Wallet className="h-5 w-5" aria-hidden="true" />
          </span>
          {isFinanceLive ? (
            <Link
              href="/keuangan"
              className="text-xs font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Buka
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>Belum tersedia</span>
            </span>
          )}
        </div>

        {!isFinanceLive ? (
          <div className="flex flex-col gap-1">
            <p className="text-xs text-muted-foreground">Keuangan bulan ini</p>
            <p className="text-sm font-semibold text-foreground">
              {isLoadingFinance ? "Memuat..." : "Catatan manual belum aktif"}
            </p>
            <p className="text-xs text-muted-foreground">
              Pemasukan, utang, dan tujuan menabung
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <p className="text-xs text-muted-foreground">
              {validSummary
                ? "Pemasukan bulan ini"
                : `Tujuan menabung (${goalsCount})`}
            </p>
            <p className="font-display tabular-nums-idr text-2xl font-bold tracking-tight text-foreground">
              {validSummary
                ? formatIdr(validSummary.totalIncomeIdr)
                : goalsTotalIdr !== null
                  ? formatIdr(goalsTotalIdr)
                  : "-"}
            </p>
            <div className="flex flex-col gap-1 border-t border-border/60 pt-2 text-[11px] tabular-nums-idr text-muted-foreground">
              {activeDebtIdr !== null ? (
                <div className="flex items-center justify-between gap-2">
                  <span>Pokok utang</span>
                  <span className="font-semibold text-foreground">
                    {formatIdr(activeDebtIdr)}
                  </span>
                </div>
              ) : null}
              {validSummary && goalsTotalIdr !== null ? (
                <div className="flex items-center justify-between gap-2">
                  <span>Tujuan ({goalsCount})</span>
                  <span className="font-semibold text-foreground">
                    {formatIdr(goalsTotalIdr)}
                  </span>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </article>

      {/* Card 4: Pola pemicu & ringkasan Jeda */}
      <article
        style={{ "--dash-delay": "285ms" } as React.CSSProperties}
        className={cn(
          INTERACTIVE_CARD_SURFACE,
          "dash-card-enter group col-span-2 flex flex-col justify-between gap-3 p-4 sm:col-span-1 sm:p-5",
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-foreground transition-transform duration-200 group-hover:scale-105">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="tabular-nums-idr text-[11px] font-medium text-muted-foreground">
            Jeda: {jeda.sessionsInWindow} sesi ({windowDays} hari)
          </span>
        </div>

        {!triggerPattern.sufficientData ||
        triggerPattern.topTriggers.length === 0 ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs font-semibold text-foreground">
                Data pemicu belum cukup
              </p>
              <span className="tabular-nums-idr text-[11px] font-semibold text-primary">
                {triggerPattern.sampleSize}/{triggerPattern.minRequired}
              </span>
            </div>
            <div
              aria-hidden="true"
              className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                className="bar-grow h-full w-full origin-left rounded-full bg-primary transition-transform duration-500 ease-[var(--ease-pulih)]"
                style={{
                  transform: `scaleX(${triggerPattern.sampleSize > 0 ? Math.max(0.06, triggerProgress) : 0})`,
                }}
              />
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Tercatat {triggerPattern.sampleSize} dari minimal{" "}
              {triggerPattern.minRequired} hari berpemicu ({triggerPattern.windowDays}{" "}
              hari).
            </p>
          </div>
        ) : (
          <ul
            aria-label="Daftar frekuensi pemicu berdasarkan laporan mandiri"
            className="flex flex-col gap-2"
          >
            {triggerPattern.topTriggers.slice(0, 2).map((item) => {
              const ratio =
                maxTriggerCount > 0
                  ? Math.max(0.1, item.count / maxTriggerCount)
                  : 0.1;
              return (
                <li key={item.trigger} className="flex flex-col gap-1">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="truncate font-medium text-foreground">
                      {formatTriggerLabel(item.trigger)}
                    </span>
                    <span className="shrink-0 tabular-nums-idr text-[11px] text-muted-foreground">
                      {item.count} kali tercatat
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className="bar-grow h-full w-full origin-left rounded-full bg-primary"
                      style={{ transform: `scaleX(${ratio})` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </article>
    </section>
  );
}

interface KaryaPreviewSectionProps {
  userId: string | null;
  karya: DashboardKarya;
  jobs?: readonly KaryaJob[];
  hasLiveJobs?: boolean;
  isLoadingJobs?: boolean;
}

export function KaryaPreviewSection({
  userId,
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
    <section
      aria-labelledby="karya-preview-judul"
      style={{ "--dash-delay": "320ms" } as React.CSSProperties}
      className="dash-card-enter flex flex-col gap-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2
            id="karya-preview-judul"
            className="text-base font-semibold tracking-tight text-foreground sm:text-lg"
          >
            Pekerjaan Sah Terverifikasi (Karya)
          </h2>
          {karya.available && karya.confirmedIncomeIdr !== null ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-card px-3 py-0.5 text-xs font-medium text-foreground">
              <span className="text-muted-foreground">Pendapatan:</span>
              <span className="tabular-nums-idr font-semibold text-primary">
                {formatIdr(karya.confirmedIncomeIdr)}
              </span>
            </span>
          ) : !isLive ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>Belum tersedia</span>
            </span>
          ) : hasLiveJobs ? (
            <span className="tabular-nums-idr rounded-full border border-border/70 bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
              {visibleJobs.length > 0
                ? `${visibleJobs.length} tugas terbuka`
                : "Terbuka"}
            </span>
          ) : null}
        </div>

        {isLive ? (
          <Button
            asChild
            size="sm"
            variant="outline"
            className="min-h-11 w-full rounded-xl sm:w-fit"
          >
            <Link href="/karya">Lihat Semua Tugas</Link>
          </Button>
        ) : null}
      </div>

      {isLoadingJobs ? (
        <Card className={cn(SOFT_CARD_SURFACE, "p-5")}>
          <p className="text-sm text-muted-foreground">
            Memuat daftar pekerjaan terbuka...
          </p>
        </Card>
      ) : !isLive ? (
        <Card className={cn(SOFT_CARD_SURFACE, "p-5")}>
          <p className="text-sm text-muted-foreground">
            Modul Karya belum aktif. Pekerjaan sah terverifikasi dan ringkasan
            pendapatan akan tampil otomatis di sini.
          </p>
        </Card>
      ) : visibleJobs.length === 0 ? (
        <Card className={cn(SOFT_CARD_SURFACE, "flex flex-wrap items-center justify-between gap-3 p-5")}>
          <p className="text-sm text-muted-foreground">
            Belum ada pekerjaan terbuka saat ini.{" "}
            {karya.activeAssignmentsCount ?? 0} tugas sedang berjalan.
          </p>
          <Button asChild size="sm" variant="outline" className="min-h-11 rounded-xl">
            <Link href="/karya">Buka Karya</Link>
          </Button>
        </Card>
      ) : visibleJobs.length === 1 ? (
        (() => {
          const job = visibleJobs[0]!;
          return (
            <Link
              href={`/karya/${job.id}`}
              className={cn(
                SOFT_CARD_SURFACE,
                "group flex flex-col overflow-hidden transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[var(--card-shadow-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:flex-row",
              )}
            >
              <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-muted sm:aspect-auto sm:w-64">
                <JobCover
                  job={job}
                  userId={userId}
                  sizes="(min-width: 640px) 256px, 100vw"
                  className="transition-transform duration-500 ease-[var(--ease-pulih)] group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-5">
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
                    {partnerOrganizationName(job.partner)}
                  </p>
                  {job.description ? (
                    <p className="line-clamp-2 text-sm text-muted-foreground">
                      {job.description}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-3">
                  <span className="font-display tabular-nums-idr text-lg font-bold text-primary">
                    {formatIdr(job.rewardIdr)}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-foreground group-hover:text-primary">
                    <span>Detail pekerjaan</span>
                    <ChevronRight
                      className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </div>
            </Link>
          );
        })()
      ) : (
        <ul
          className={cn(
            "grid list-none grid-cols-1 gap-4 sm:gap-5",
            visibleJobs.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3",
          )}
        >
          {visibleJobs.map((job) => (
            <li key={job.id} className="min-w-0">
              <Link
                href={`/karya/${job.id}`}
                className={cn(
                  SOFT_CARD_SURFACE,
                  "group flex h-full flex-col overflow-hidden transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[var(--card-shadow-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                )}
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border/60 bg-muted">
                  <JobCover
                    job={job}
                    userId={userId}
                    sizes={
                      visibleJobs.length === 2
                        ? "(min-width: 768px) 50vw, 100vw"
                        : "(min-width: 768px) 33vw, 100vw"
                    }
                    className="transition-transform duration-500 ease-[var(--ease-pulih)] group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between gap-3 p-4 sm:p-5">
                  <div className="flex flex-col gap-1.5">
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
                      {partnerOrganizationName(job.partner)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-3">
                    <span className="font-display tabular-nums-idr text-base font-bold text-primary">
                      {formatIdr(job.rewardIdr)}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-foreground group-hover:text-primary">
                      <span>Detail</span>
                      <ChevronRight
                        className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
