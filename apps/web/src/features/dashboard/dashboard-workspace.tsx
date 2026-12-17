"use client";

import * as React from "react";
import Link from "next/link";
import {
  Briefcase,
  CalendarCheck2,
  ChevronRight,
  Lock,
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
import { useProfile } from "@/features/auth/profile-form";
import { useSession } from "@/features/auth/use-session";
import { useAppointments } from "@/features/consultation/consultation-api";
import { resolveFinancePeriod } from "@/features/finance/constants";
import {
  useFinanceDebts,
  useFinanceGoals,
  useFinanceSummary,
} from "@/features/finance/finance-api";
import { useKaryaJobs } from "@/features/karya/karya-api";
import { shiftIsoDate } from "@/features/recovery/constants";
import { useRecoveryCheckins } from "@/features/recovery/recovery-api";
import { ApiClientError } from "@/lib/api/client";
import { mapApiErrorToUiCopy } from "@/lib/api/error-copy";
import { formatDateId } from "@/lib/format";
import { formatTriggerLabel } from "@/lib/recovery-labels";
import { cn } from "@/lib/utils";
import {
  DEFAULT_DASHBOARD_WINDOW_DAYS,
  WINDOW_DAY_OPTIONS,
  type DashboardWindowDays,
} from "./constants";
import { DashboardActionsCard } from "./dashboard-actions-card";
import { useDashboardSummary } from "./dashboard-api";
import {
  FinanceSnapshotCard,
  KaryaPreviewSection,
  NyalaHeroCard,
  getGreetingByTimezone,
} from "./dashboard-sections";
import { TriggerPatternCard } from "./trigger-pattern-card";

// Protected recovery dashboard workspace aggregating Nyala, Jeda, Finance, Karya, and recommendations.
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
  const profileQuery = useProfile(enabled ? session.userId : null);

  const data = dashboardQuery.data;
  const localToday = data?.localToday ?? null;
  const sevenDaysAgo = localToday ? shiftIsoDate(localToday, -6) : null;
  const monthPeriod = localToday
    ? resolveFinancePeriod("BULAN_INI", localToday)
    : { from: "", to: "" };

  const weekCheckinsQuery = useRecoveryCheckins(
    session.userId,
    sevenDaysAgo,
    localToday,
    Boolean(enabled && sevenDaysAgo && localToday),
  );

  const financeSummaryQuery = useFinanceSummary(
    session.userId,
    monthPeriod,
    Boolean(enabled && localToday),
  );

  const financeDebtsQuery = useFinanceDebts(
    session.userId,
    "ACTIVE",
    Boolean(enabled && data),
  );

  const financeGoalsQuery = useFinanceGoals(
    session.userId,
    null,
    Boolean(enabled && data),
  );

  const karyaJobsQuery = useKaryaJobs(
    session.userId,
    {},
    Boolean(enabled && data),
  );

  const appointmentsQuery = useAppointments(
    session.userId,
    Boolean(enabled && data),
  );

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

  if (dashboardQuery.isError || !data) {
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

  const { recovery, jeda, karya, finance, consultation } = data;
  const username =
    typeof profileQuery.data?.username === "string" &&
    profileQuery.data.username.trim() !== ""
      ? profileQuery.data.username.trim()
      : null;
  const greetingBase = getGreetingByTimezone(
    profileQuery.data?.timezone ?? data.timezone,
  );
  const greetingTitle = username ? `${greetingBase}, @${username}` : greetingBase;

  const updateNote = recovery.todayProvisional
    ? `${formatDateId(data.localToday)} · Hari ini belum diisi`
    : `${formatDateId(data.localToday)} · Diperbarui ${formatDateId(data.asOfDate)}`;

  const firstJobsPage = karyaJobsQuery.data?.pages?.[0]?.items;
  const hasLiveJobs = Array.isArray(firstJobsPage);
  const jobs =
    karyaJobsQuery.data?.pages.flatMap((page) =>
      Array.isArray(page?.items) ? page.items : [],
    ) ?? [];

  const liveAppointments = Array.isArray(appointmentsQuery.data)
    ? appointmentsQuery.data
    : null;
  const nextAppointment =
    liveAppointments
      ?.filter(
        (item) =>
          item &&
          (item.status === "REQUESTED" || item.status === "CONFIRMED") &&
          typeof item.slot?.startsAt === "string",
      )
      .sort((a, b) => a.slot.startsAt.localeCompare(b.slot.startsAt))[0] ??
    null;
  const consultationAvailable =
    consultation.available || liveAppointments !== null;

  const quickShortcuts = [
    {
      label: "Check-in Nyala",
      href: "/check-in",
      icon: <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />,
      status: null,
    },
    {
      label: "Keuangan",
      href: "/keuangan",
      icon: <Wallet className="h-4 w-4" aria-hidden="true" />,
      status: null,
    },
    {
      label: "Jelajah Karya",
      href: "/karya",
      icon: <Briefcase className="h-4 w-4" aria-hidden="true" />,
      status: null,
    },
    {
      label: "Konsultasi",
      href: "/konsultasi",
      icon: <Stethoscope className="h-4 w-4" aria-hidden="true" />,
      status: consultation.available
        ? consultation.nextAppointmentAt
          ? formatDateId(consultation.nextAppointmentAt)
          : "Lihat jadwal"
        : liveAppointments !== null
          ? nextAppointment
            ? formatDateId(nextAppointment.slot.startsAt)
            : "Lihat jadwal"
          : "Belum tersedia",
    },
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        meta={<span>{updateNote}</span>}
        title={greetingTitle}
        actions={
          <div
            role="group"
            aria-label="Filter rentang hari analisis"
            className="grid w-full grid-cols-4 items-center gap-1 rounded-xl border border-border/80 bg-card p-1 shadow-[var(--card-shadow)] sm:inline-flex sm:w-auto"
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
                    "tabular-nums-idr inline-flex min-h-11 cursor-pointer items-center justify-center whitespace-nowrap rounded-lg px-2 text-xs font-semibold transition-[background-color,color,box-shadow,transform] duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-9 sm:px-3.5",
                    active
                      ? "bg-primary text-primary-foreground shadow-[var(--control-shadow)]"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                  )}
                >
                  {days} hari
                </button>
              );
            })}
          </div>
        }
      />

      <section
        aria-label="Ringkasan Nyala dan Jeda"
        className={cn(
          "grid items-stretch gap-5 transition-opacity duration-200 md:grid-cols-12",
          dashboardQuery.isFetching && "opacity-75",
        )}
      >
        <NyalaHeroCard
          recovery={recovery}
          checkins={weekCheckinsQuery.data}
        />

        <div className="flex flex-col justify-between gap-4 md:col-span-5">
          <Card className="flex flex-1 flex-col justify-between bg-secondary/55">
            <CardHeader className="gap-2.5 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-primary">
                  Jeda · Intervensi cepat
                </span>
                <span className="text-xs font-medium text-muted-foreground">
                  {jeda.consentActive ? "Simpan sesi aktif" : "Mode lokal"}
                </span>
              </div>

              <CardTitle className="font-display tabular-nums-idr text-2xl font-bold tracking-tight sm:text-3xl">
                {jeda.sessionsInWindow} sesi ({windowDays} hari)
              </CardTitle>

              <CardDescription className="text-xs leading-relaxed">
                Total tersimpan {jeda.totalSessions} sesi
                {jeda.lastTrigger
                  ? `, pemicu terakhir ${formatTriggerLabel(jeda.lastTrigger)}`
                  : "."}
              </CardDescription>
            </CardHeader>

            <CardContent className="flex flex-col gap-3 border-t border-border/70 pt-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <span className="text-xs text-muted-foreground">
                {jeda.lastSessionAt
                  ? `Terakhir ${formatDateId(jeda.lastSessionAt)}`
                  : "Tersedia kapan saja"}
              </span>
              <Button asChild size="sm" className="min-h-11 w-full sm:w-auto">
                <Link href="/jeda">Mulai Jeda</Link>
              </Button>
            </CardContent>
          </Card>

          <nav
            aria-label="Pintasan modul pemulihan"
            className="grid grid-cols-2 gap-2.5 sm:gap-3"
          >
            {quickShortcuts.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex min-h-14 items-center justify-between gap-2 rounded-xl border border-border/80 bg-card px-3.5 py-3 shadow-[var(--card-shadow)] transition-[border-color,background-color,box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-secondary/30 hover:shadow-[var(--card-shadow-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="shrink-0 text-primary">{item.icon}</span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-semibold leading-snug text-foreground">
                      {item.label}
                    </span>
                    {item.status ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                        {!consultationAvailable ? (
                          <Lock className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                        ) : null}
                        <span className="truncate">{item.status}</span>
                      </span>
                    ) : null}
                  </span>
                </span>
                <ChevronRight
                  className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-primary"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </nav>
        </div>
      </section>

      <div
        className={cn(
          "grid min-w-0 items-stretch gap-5 transition-opacity duration-200 lg:grid-cols-12",
          dashboardQuery.isFetching && "opacity-75",
        )}
      >
        <div className="min-w-0 lg:col-span-7">
          <FinanceSnapshotCard
            finance={finance}
            summary={financeSummaryQuery.data}
            debts={financeDebtsQuery.data}
            goals={financeGoalsQuery.data}
            isLoading={
              financeSummaryQuery.isLoading ||
              financeDebtsQuery.isLoading ||
              financeGoalsQuery.isLoading
            }
          />
        </div>

        <div className="min-w-0 lg:col-span-5">
          <TriggerPatternCard pattern={data.triggerPattern} className="h-full" />
        </div>
      </div>

      <div
        className={cn(
          "grid min-w-0 items-stretch gap-5 transition-opacity duration-200 lg:grid-cols-12",
          dashboardQuery.isFetching && "opacity-75",
        )}
      >
        <div className="min-w-0 lg:col-span-7">
          <DashboardActionsCard
            actions={data.actions}
            dismissedCodes={dismissedCodes}
            onDismiss={handleDismiss}
            onRestoreAll={handleRestoreAll}
            className="h-full"
          />
        </div>

        <div className="min-w-0 lg:col-span-5">
          <CrisisReferralCard referral={data.crisisReferral} className="h-full" />
        </div>
      </div>

      <KaryaPreviewSection
        karya={karya}
        jobs={jobs}
        hasLiveJobs={hasLiveJobs}
        isLoadingJobs={karyaJobsQuery.isLoading}
      />

      <p className="border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
        {data.disclaimer}
      </p>
    </div>
  );
}
