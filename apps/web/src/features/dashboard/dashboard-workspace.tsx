"use client";

import * as React from "react";
import Link from "next/link";
import {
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
import { Badge } from "@/components/ui/badge";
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

interface ModuleCardDescriptor {
  id: string;
  title: string;
  icon: React.ReactNode;
  available: boolean;
  summaryText: string;
  detailText: string;
  href?: string;
  hrefLabel?: string;
}

function FutureModuleCard({ module }: { module: ModuleCardDescriptor }) {
  return (
    <Card>
      <CardHeader className="gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
            {module.icon}
            <span>{module.title}</span>
          </span>
          <Badge variant={module.available ? "secondary" : "outline"}>
            {module.available ? (
              "Aktif"
            ) : (
              <>
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span>Belum tersedia</span>
              </>
            )}
          </Badge>
        </div>
        <CardTitle className="tabular-nums-idr text-lg">
          {module.summaryText}
        </CardTitle>
        <CardDescription className="text-xs leading-relaxed">
          {module.detailText}
        </CardDescription>
      </CardHeader>
      {module.available && module.href && module.hrefLabel ? (
        <CardContent>
          <Button asChild variant="outline" size="sm" className="min-h-11">
            <Link href={module.href}>{module.hrefLabel}</Link>
          </Button>
        </CardContent>
      ) : null}
    </Card>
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

  const moduleCards: ModuleCardDescriptor[] = [
    {
      id: "karya",
      title: "Karya",
      icon: <Briefcase className="h-4 w-4" aria-hidden="true" />,
      available: karya.available,
      summaryText: karya.available
        ? formatIdr(karya.confirmedIncomeIdr ?? "0")
        : "Modul Karya belum aktif",
      detailText: karya.available
        ? `Pendapatan terkonfirmasi · ${karya.activeAssignmentsCount ?? 0} tugas aktif.`
        : "Ringkasan tugas produktif dan pendapatan terkonfirmasi akan tampil otomatis setelah fitur Karya aktif.",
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
        ? `Total alokasi aktual pada ${finance.goalsCount ?? 0} tujuan menabung.`
        : "Catatan pemasukan, utang, dan tujuan menabung manual akan tersambung setelah fitur Keuangan dibuka.",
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
        ? "Jadwal pendampingan profesional terdekatmu."
        : "Rujukan publik resmi tetap tersedia lewat Bantuan; jadwal sesi terstruktur dibuka pada tahap berikutnya.",
      href: "/konsultasi",
      hrefLabel: "Lihat jadwal",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">Laporan mandiri</Badge>
            <Badge variant="outline">
              {recovery.todayProvisional
                ? `Sampai ${formatDateId(recovery.asOfDate)} · hari ini belum diisi`
                : `Diperbarui ${formatDateId(data.asOfDate)}`}
            </Badge>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Ringkasan Pemulihan
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Pantau streak check-in Nyala, pola pemicu, aktivitas Jeda, dan
            langkah harian terurut dari data akunmu.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter rentang hari analisis"
          className="flex flex-wrap items-center gap-1.5"
        >
          {WINDOW_DAY_OPTIONS.map((days) => {
            const active = windowDays === days;
            return (
              <Button
                key={days}
                type="button"
                size="sm"
                variant={active ? "default" : "outline"}
                aria-pressed={active}
                className={cn("tabular-nums-idr min-h-11")}
                onClick={() => setWindowDays(days)}
              >
                {days} hari
              </Button>
            );
          })}
        </div>
      </div>

      <section
        aria-label="Ringkasan Nyala dan Jeda"
        className="grid gap-4 md:grid-cols-12"
      >
        <Card className="md:col-span-7">
          <CardHeader className="gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <CalendarCheck2 className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Nyala · Check-in Harian</span>
              </span>
              <Badge variant="outline">
                Hari ini: {formatGamblingStatusLabel(recovery.todayStatus)}
              </Badge>
            </div>
            {recovery.hideStreak ? (
              <div className="rounded-lg border border-border bg-muted/30 p-3.5 text-sm">
                <p className="font-medium text-foreground">
                  Angka streak disembunyikan
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Kamu tetap bisa mencatat check-in harian dan membuka milestone.{" "}
                  <Link
                    href="/pengaturan"
                    className="rounded-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    Atur di Pengaturan
                  </Link>
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <p className="text-xs text-muted-foreground">Streak check-in</p>
                  <p className="tabular-nums-idr mt-1 text-2xl font-semibold text-foreground">
                    {recovery.checkinStreak} hari
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Bebas judi (laporan sendiri)</span>
                  </p>
                  <p className="tabular-nums-idr mt-1 text-2xl font-semibold text-foreground">
                    {recovery.confirmedNoStreak} hari
                  </p>
                </div>
              </div>
            )}
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
            <div className="flex flex-wrap gap-x-4 gap-y-1 tabular-nums-idr">
              <span>Total check-in: {recovery.totalCheckins}</span>
              <span>Bebas judi: {recovery.confirmedNoDays}</span>
              <span>Lewati: {recovery.skippedDays}</span>
              <span>Kosong: {recovery.emptyDays}</span>
              <span>Milestone: {recovery.milestones.length}</span>
            </div>
            <Button asChild size="sm" variant="outline" className="min-h-11">
              <Link href="/check-in">Buka Nyala Check-in</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="md:col-span-5">
          <CardHeader className="gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Compass className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Jeda · Intervensi Cepat</span>
              </span>
              <Badge variant={jeda.consentActive ? "secondary" : "outline"}>
                {jeda.consentActive
                  ? "Simpan sesi aktif"
                  : "Mode lokal · belum opt-in"}
              </Badge>
            </div>
            <CardTitle className="tabular-nums-idr text-2xl">
              {jeda.sessionsInWindow} sesi ({windowDays} hari)
            </CardTitle>
            <CardDescription className="text-xs leading-relaxed">
              Total riwayat tersimpan: {jeda.totalSessions} sesi
              {jeda.lastTrigger
                ? ` · pemicu terakhir: ${formatTriggerLabel(jeda.lastTrigger)}`
                : "."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <span className="text-xs text-muted-foreground">
              {jeda.lastSessionAt
                ? `Sesi terakhir ${formatDateId(jeda.lastSessionAt)}`
                : "Selalu bisa dipakai tanpa menyimpan riwayat"}
            </span>
            <Button asChild size="sm" variant="outline" className="min-h-11">
              <Link href="/jeda">Buka Jeda</Link>
            </Button>
          </CardContent>
        </Card>
      </section>

      <div className="grid min-w-0 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
          <DashboardActionsCard
            actions={data.actions}
            dismissedCodes={dismissedCodes}
            onDismiss={handleDismiss}
            onRestoreAll={handleRestoreAll}
          />
          <TriggerPatternCard pattern={data.triggerPattern} />
        </div>

        <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
          <CrisisReferralCard referral={data.crisisReferral} />
          {moduleCards.map((module) => (
            <FutureModuleCard key={module.id} module={module} />
          ))}
        </div>
      </div>

      <p className="rounded-lg border border-border bg-muted/30 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        {data.disclaimer}
      </p>
    </div>
  );
}
