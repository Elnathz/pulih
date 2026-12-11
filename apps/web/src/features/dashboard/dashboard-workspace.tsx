"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  CalendarCheck2,
  Compass,
  Lock,
  ShieldCheck,
  Stethoscope,
  Wallet,
} from "lucide-react";
import { CrisisReferralCard } from "@/components/shared/crisis-referral-card";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useSession } from "@/features/auth/use-session";
import { ApiClientError } from "@/lib/api/client";
import { mapApiErrorToUiCopy } from "@/lib/api/error-copy";
import { formatDateId, formatIdr } from "@/lib/format";
import {
  formatGamblingStatusLabel,
  formatTriggerLabel,
} from "@/lib/recovery-labels";
import { cn } from "@/lib/utils";
import {
  DEFAULT_DASHBOARD_WINDOW_DAYS,
  WINDOW_DAY_OPTIONS,
  type DashboardWindowDays,
} from "./constants";
import { DashboardActionsCard } from "./dashboard-actions-card";
import { useDashboardSummary } from "./dashboard-api";
import { TriggerPatternCard } from "./trigger-pattern-card";

interface ModuleRowDescriptor {
  id: string;
  title: string;
  icon: React.ReactNode;
  available: boolean;
  summaryText: string;
  detailText: string;
  href?: string;
  hrefLabel?: string;
}

function ModulesOverviewGrid({ modules }: { modules: ModuleRowDescriptor[] }) {
  return (
    <section aria-label="Modul pendamping lain" className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold text-muted-foreground">
        Modul lain
      </h2>
      <ul className="grid list-none grid-cols-1 gap-4 md:grid-cols-3">
        {modules.map((module) => (
          <li key={module.id} className="min-w-0">
            <Card className="flex h-full flex-col justify-between gap-3 p-5 transition-[border-color] duration-150 hover:border-primary/35">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5 text-sm font-medium text-foreground">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary text-primary">
                      {module.icon}
                    </span>
                    <span className="truncate">{module.title}</span>
                  </div>
                  {!module.available ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-sm bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      <span>Belum tersedia</span>
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-col gap-1">
                  <p className="font-display tabular-nums-idr text-lg font-semibold text-foreground">
                    {module.summaryText}
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {module.detailText}
                  </p>
                </div>
              </div>

              {module.available && module.href && module.hrefLabel ? (
                <div className="border-t border-border pt-3">
                  <Link
                    href={module.href}
                    className="group inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-primary underline decoration-primary/30 underline-offset-4 transition-[color,text-decoration-color] duration-150 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span>{module.hrefLabel}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              ) : null}
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Protected recovery dashboard workspace (`WBS 2.10`, `PRD F10`, `D-028`).
 */
export function DashboardWorkspace() {
  const session = useSession();
  const enabled = session.status === "masuk" && Boolean(session.userId);

  const [windowDays, setWindowDays] = React.useState<DashboardWindowDays>(
    DEFAULT_DASHBOARD_WINDOW_DAYS,
  );
  const [dismissedCodes, setDismissedCodes] = React.useState<Set<string>>(
    () => new Set(),
  );

  const dashboardQuery = useDashboardSummary(session.userId, windowDays, enabled);

  const handleDismiss = (code: string) => {
    setDismissedCodes((prev) => {
      const next = new Set(prev);
      next.add(code);
      return next;
    });
  };

  const handleRestoreAll = () => {
    setDismissedCodes(new Set());
  };

  if (session.loading || (enabled && dashboardQuery.isLoading)) {
    return (
      <div className="flex flex-col gap-4">
        <LoadingState label="Memuat ringkasan dashboard..." />
      </div>
    );
  }

  if (!enabled) {
    return (
      <ErrorState
        title="Sesi akun belum aktif"
        description="Masuk ke akunmu terlebih dahulu untuk melihat ringkasan pemulihan dan rekomendasi harian."
      />
    );
  }

  if (dashboardQuery.isError || !dashboardQuery.data) {
    const mapped = mapApiErrorToUiCopy(dashboardQuery.error);
    const forbidden =
      dashboardQuery.error instanceof ApiClientError &&
      dashboardQuery.error.status === 403;
    const secondaryAction = forbidden
      ? { label: "Buka Persetujuan Akun", href: "/onboarding" }
      : mapped.isAuthExpired
        ? { label: "Masuk kembali", href: "/login?sesi=kedaluwarsa" }
        : mapped.showJedaShortcut
          ? { label: "Buka Jeda", href: "/jeda" }
          : undefined;
    return (
      <div className="flex flex-col gap-4">
        <ErrorState
          tone={mapped.variant}
          eyebrow={mapped.eyebrow}
          title={
            forbidden
              ? "Dashboard belum aktif untuk akun ini"
              : mapped.title
          }
          description={
            forbidden
              ? "Pastikan akun pemulihan Anda sudah aktif dan persetujuan Ketentuan serta Privasi sudah diberikan."
              : mapped.description
          }
          requestId={mapped.requestId}
          onRetry={
            mapped.canRetry ? () => void dashboardQuery.refetch() : undefined
          }
          secondaryAction={secondaryAction}
        />
      </div>
    );
  }

  const data = dashboardQuery.data;
  const { recovery, jeda, karya, finance, consultation } = data;

  const moduleRows: ModuleRowDescriptor[] = [
    {
      id: "karya",
      title: "Karya",
      icon: <Briefcase className="h-4 w-4" aria-hidden="true" />,
      available: karya.available,
      summaryText: karya.available
        ? formatIdr(karya.confirmedIncomeIdr ?? "0")
        : "Modul Karya belum aktif",
      detailText: karya.available
        ? `${karya.activeAssignmentsCount ?? 0} tugas aktif.`
        : "Tampil otomatis setelah Karya aktif.",
      href: "/karya",
      hrefLabel: "Buka Karya",
    },
    {
      id: "finance",
      title: "Keuangan",
      icon: <Wallet className="h-4 w-4" aria-hidden="true" />,
      available: finance.available,
      summaryText: finance.available
        ? formatIdr(finance.actualGoalsTotalIdr ?? "0")
        : "Catatan Keuangan belum aktif",
      detailText: finance.available
        ? `${finance.goalsCount ?? 0} tujuan menabung.`
        : "Tersambung setelah Keuangan dibuka.",
      href: "/keuangan",
      hrefLabel: "Buka Keuangan",
    },
    {
      id: "consultation",
      title: "Konsultasi",
      icon: <Stethoscope className="h-4 w-4" aria-hidden="true" />,
      available: consultation.available,
      summaryText: consultation.available
        ? consultation.nextAppointmentAt
          ? formatDateId(consultation.nextAppointmentAt)
          : "Belum ada jadwal"
        : "Booking Konsultasi belum aktif",
      detailText: consultation.available
        ? "Jadwal terdekat."
        : "Rujukan resmi tersedia di Bantuan.",
      href: "/konsultasi",
      hrefLabel: "Lihat jadwal",
    },
  ];

  const updateNote = recovery.todayProvisional
    ? `Laporan mandiri sampai ${formatDateId(recovery.asOfDate)} (hari ini belum diisi)`
    : `Laporan mandiri diperbarui ${formatDateId(data.asOfDate)}`;

  const quickActions = [
    {
      label: "Check-in Nyala",
      href: "/check-in",
      icon: <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />,
    },
    {
      label: "Mulai Jeda",
      href: "/jeda",
      icon: <Compass className="h-4 w-4" aria-hidden="true" />,
    },
    {
      label: "Catat Keuangan",
      href: "/keuangan",
      icon: <Wallet className="h-4 w-4" aria-hidden="true" />,
    },
    {
      label: "Jelajah Karya",
      href: "/karya",
      icon: <Briefcase className="h-4 w-4" aria-hidden="true" />,
    },
  ] as const;

  const confirmedRatio =
    recovery.totalCheckins > 0
      ? Math.min(1, recovery.confirmedNoDays / recovery.totalCheckins)
      : 0;
  const latestMilestone =
    recovery.milestones.length > 0
      ? recovery.milestones[recovery.milestones.length - 1]
      : null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        meta={<span>{updateNote}</span>}
        title="Ringkasan Pemulihan"
        actions={
          <div
            role="group"
            aria-label="Filter rentang hari analisis"
            className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/50 p-1"
          >
            {WINDOW_DAY_OPTIONS.map((days) => {
              const active = windowDays === days;
              return (
                <button
                  key={days}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setWindowDays(days)}
                  className={cn(
                    "tabular-nums-idr inline-flex min-h-11 cursor-pointer items-center justify-center rounded-sm px-3.5 text-xs font-semibold transition-[background-color,color,transform] duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-background/80 hover:text-foreground",
                  )}
                >
                  {days} hari
                </button>
              );
            })}
          </div>
        }
      />

      <nav
        aria-label="Aksi cepat dashboard"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        {quickActions.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group flex min-h-14 items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 transition-[border-color,background-color] duration-150 hover:border-primary/40 hover:bg-secondary/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary text-primary">
                {item.icon}
              </span>
              <span className="truncate text-sm font-semibold text-foreground">
                {item.label}
              </span>
            </span>
            <ArrowRight
              className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-primary"
              aria-hidden="true"
            />
          </Link>
        ))}
      </nav>

      <section
        aria-label="Ringkasan Nyala dan Jeda"
        className={cn(
          "grid gap-5 transition-opacity duration-200 md:grid-cols-12",
          dashboardQuery.isFetching && "opacity-75",
        )}
      >
        <Card className="flex flex-col justify-between border-primary bg-primary text-primary-foreground [--ring:var(--primary-foreground)] md:col-span-7">
          <CardHeader className="gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-primary-foreground/85">
                <span className="flex size-7 items-center justify-center rounded-md bg-primary-foreground/15 text-primary-foreground">
                  <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>Nyala — Check-in Harian</span>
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
                  Kamu tetap bisa mencatat check-in harian dan membuka milestone.{" "}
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
                <div className="flex flex-col gap-1">
                  <p className="text-xs font-medium text-primary-foreground/75">
                    Streak check-in
                  </p>
                  <p className="font-display tabular-nums-idr text-4xl font-bold tracking-tight text-primary-foreground">
                    {recovery.checkinStreak}{" "}
                    <span className="text-base font-medium text-primary-foreground/75">
                      hari
                    </span>
                  </p>
                </div>
                <div className="flex flex-col gap-1 sm:pl-5">
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-foreground/75">
                    <ShieldCheck
                      className="h-3.5 w-3.5 text-primary-foreground/90"
                      aria-hidden="true"
                    />
                    <span>Bebas judi (laporan sendiri)</span>
                  </p>
                  <p className="font-display tabular-nums-idr text-4xl font-bold tracking-tight text-primary-foreground">
                    {recovery.confirmedNoStreak}{" "}
                    <span className="text-base font-medium text-primary-foreground/75">
                      hari
                    </span>
                  </p>
                </div>
              </div>
            )}
            <div className="flex flex-col gap-2 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-primary-foreground/80">
                <span>
                  {latestMilestone
                    ? `Milestone terbaru: ${latestMilestone.label}`
                    : "Catat hari pertamamu untuk membuka milestone"}
                </span>
                <span className="tabular-nums-idr font-medium">
                  {recovery.totalCheckins > 0
                    ? `${Math.round(confirmedRatio * 100)}% hari bebas judi`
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

          <CardContent className="flex flex-wrap items-center justify-between gap-3 border-t border-primary-foreground/15 pt-4 text-xs text-primary-foreground/80">
            <div className="flex flex-wrap gap-x-4 gap-y-1 tabular-nums-idr">
              <span>Total check-in: {recovery.totalCheckins}</span>
              <span>Bebas judi: {recovery.confirmedNoDays}</span>
              <span>Lewati: {recovery.skippedDays}</span>
              <span>Kosong: {recovery.emptyDays}</span>
              <span>Milestone: {recovery.milestones.length}</span>
            </div>
            <Button
              asChild
              size="sm"
              className="min-h-11 bg-primary-foreground text-primary hover:bg-primary-foreground/90"
            >
              <Link href="/check-in">Buka Nyala Check-in</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between bg-secondary/55 md:col-span-5">
          <CardHeader className="gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-primary">
                <span className="flex size-7 items-center justify-center rounded-md bg-card text-primary">
                  <Compass className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>Jeda — Intervensi Cepat</span>
              </span>
              <span className="text-xs font-medium text-muted-foreground">
                {jeda.consentActive
                  ? "Simpan sesi aktif"
                  : "Mode lokal (belum opt-in)"}
              </span>
            </div>

            <CardTitle className="font-display tabular-nums-idr text-3xl font-bold tracking-tight">
              {jeda.sessionsInWindow} sesi ({windowDays} hari)
            </CardTitle>

            <CardDescription className="text-xs leading-relaxed">
              Total riwayat tersimpan {jeda.totalSessions} sesi
              {jeda.lastTrigger
                ? `, pemicu terakhir ${formatTriggerLabel(jeda.lastTrigger)}`
                : "."}
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
            <span className="text-xs text-muted-foreground">
              {jeda.lastSessionAt
                ? `Sesi terakhir ${formatDateId(jeda.lastSessionAt)}`
                : "Selalu bisa dipakai tanpa menyimpan riwayat"}
            </span>
            <Button asChild size="sm" variant="outline" className="min-h-11 bg-card">
              <Link href="/jeda">Buka Jeda</Link>
            </Button>
          </CardContent>
        </Card>
      </section>

      <div
        className={cn(
          "grid min-w-0 gap-5 transition-opacity duration-200 lg:grid-cols-12 lg:items-start",
          dashboardQuery.isFetching && "opacity-75",
        )}
      >
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-7">
          <DashboardActionsCard
            actions={data.actions}
            dismissedCodes={dismissedCodes}
            onDismiss={handleDismiss}
            onRestoreAll={handleRestoreAll}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-5 lg:col-span-5">
          <TriggerPatternCard pattern={data.triggerPattern} />
          <CrisisReferralCard referral={data.crisisReferral} />
        </div>
      </div>

      <ModulesOverviewGrid modules={moduleRows} />

      <p className="border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
        {data.disclaimer}
      </p>
    </div>
  );
}
