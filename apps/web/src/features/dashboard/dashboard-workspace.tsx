"use client";

import * as React from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { CrisisReferralCard } from "@/components/shared/crisis-referral-card";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Button } from "@/components/ui/button";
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
import { cn } from "@/lib/utils";
import {
  DEFAULT_DASHBOARD_WINDOW_DAYS,
  WINDOW_DAY_OPTIONS,
  type DashboardWindowDays,
} from "./constants";
import { DashboardActionsCard } from "./dashboard-actions-card";
import { useDashboardSummary } from "./dashboard-api";
import {
  HighlightMetricsRow,
  KaryaPreviewSection,
  NyalaHeroCard,
  getGreetingByTimezone,
} from "./dashboard-sections";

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
  const consultationStatus = consultation.available
    ? consultation.nextAppointmentAt
      ? formatDateId(consultation.nextAppointmentAt)
      : "Lihat jadwal"
    : liveAppointments !== null
      ? nextAppointment
        ? formatDateId(nextAppointment.slot.startsAt)
        : "Lihat jadwal"
      : "Belum tersedia";

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      <div className="dash-card-enter flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <p className="text-base font-semibold tracking-tight text-foreground">
            Beranda
          </p>
          <p className="text-xs text-muted-foreground">{updateNote}</p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div
            role="group"
            aria-label="Filter rentang hari analisis"
            className="grid w-full grid-cols-4 items-center gap-1 rounded-xl border border-border/70 bg-card p-1 shadow-[var(--card-shadow)] sm:inline-flex sm:w-auto"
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
                    "tabular-nums-idr inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-lg px-2 text-xs font-semibold transition-[background-color,color,box-shadow,transform] duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-8 sm:px-3",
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

          <Button
            asChild
            size="sm"
            className="min-h-11 w-full rounded-xl px-4 font-semibold shadow-[var(--control-shadow)] sm:min-h-10 sm:w-auto"
          >
            <Link href="/check-in">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Isi Check-in Hari Ini</span>
            </Link>
          </Button>
        </div>
      </div>

      <div
        className={cn(
          "grid items-start gap-5 transition-opacity duration-200 sm:pt-4 lg:grid-cols-12 lg:items-stretch lg:gap-6",
          dashboardQuery.isFetching && "opacity-75",
        )}
      >
        <div className="min-w-0 lg:col-span-8">
          <NyalaHeroCard
            greetingTitle={greetingTitle}
            recovery={recovery}
            checkins={weekCheckinsQuery.data}
            consultationAvailable={consultationAvailable}
            consultationStatus={consultationStatus}
          />
        </div>

        <div className="min-w-0 lg:col-span-4">
          <DashboardActionsCard
            actions={data.actions}
            dismissedCodes={dismissedCodes}
            onDismiss={handleDismiss}
            onRestoreAll={handleRestoreAll}
            footerSlot={
              <CrisisReferralCard referral={data.crisisReferral} compact />
            }
          />
        </div>
      </div>

      <div
        className={cn(
          "transition-opacity duration-200",
          dashboardQuery.isFetching && "opacity-75",
        )}
      >
        <HighlightMetricsRow
          recovery={recovery}
          finance={finance}
          summary={financeSummaryQuery.data}
          debts={financeDebtsQuery.data}
          goals={financeGoalsQuery.data}
          isLoadingFinance={
            financeSummaryQuery.isLoading ||
            financeDebtsQuery.isLoading ||
            financeGoalsQuery.isLoading
          }
          triggerPattern={data.triggerPattern}
          jeda={jeda}
          windowDays={windowDays}
        />
      </div>

      <KaryaPreviewSection
        userId={session.userId}
        karya={karya}
        jobs={jobs}
        hasLiveJobs={hasLiveJobs}
        isLoadingJobs={karyaJobsQuery.isLoading}
      />

      <p className="border-t border-border/70 pt-4 text-xs leading-relaxed text-muted-foreground">
        {data.disclaimer}
      </p>
    </div>
  );
}
