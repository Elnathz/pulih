"use client";

import * as React from "react";
import { CalendarClock } from "lucide-react";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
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
import { ApiClientError } from "@/lib/api/client";
import { mapApiErrorToUiCopy } from "@/lib/api/error-copy";
import { formatDateId } from "@/lib/format";
import { CheckinForm } from "./checkin-form";
import {
  EDIT_WINDOW_DAYS,
  getMonthBounds,
  getMonthKey,
  getStatusLabel,
  getTriggerLabel,
  isWithinEditWindow,
  shiftIsoDate,
  type CheckinEntry,
} from "./constants";
import { MilestonesPanel } from "./milestones-panel";
import { useRecoveryCheckins, useRecoverySummary } from "./recovery-api";
import { RecoveryCalendar } from "./recovery-calendar";
import { StreakSummary } from "./streak-summary";

function ReadOnlyCheckinCard({
  localDate,
  localToday,
  entry,
  onBackToToday,
}: {
  localDate: string;
  localToday: string;
  entry: CheckinEntry | null;
  onBackToToday: () => void;
}) {
  return (
    <Card className="dash-card-enter rounded-2xl border-border/65 bg-card shadow-[0_14px_32px_-12px_rgba(24,71,53,0.16),0_4px_12px_-3px_rgba(24,71,53,0.07)]">
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">
            <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Baca saja · di luar 7 hari terakhir</span>
          </Badge>
        </div>
        <CardTitle className="text-lg">
          Catatan tanggal {formatDateId(localDate)}
        </CardTitle>
        <CardDescription>
          Pengisian dan koreksi hanya tersedia untuk {EDIT_WINDOW_DAYS} hari
          terakhir ({formatDateId(shiftIsoDate(localToday, -EDIT_WINDOW_DAYS))}{" "}
          sampai {formatDateId(localToday)}).
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 text-sm">
        {entry ? (
          <dl className="grid gap-2 rounded-lg border border-border bg-muted/30 p-4">
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-muted-foreground">Status</dt>
              <dd className="font-medium text-foreground">
                {getStatusLabel(entry.gamblingStatus)}
              </dd>
            </div>
            {entry.urgeLevel !== null ? (
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-muted-foreground">Intensitas dorongan</dt>
                <dd className="tabular-nums-idr font-medium text-foreground">
                  {entry.urgeLevel}/10
                </dd>
              </div>
            ) : null}
            {entry.triggers.length > 0 ? (
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-muted-foreground">Pemicu</dt>
                <dd className="text-right text-foreground">
                  {entry.triggers.map(getTriggerLabel).join(", ")}
                </dd>
              </div>
            ) : null}
            {entry.note ? (
              <div className="border-t border-border pt-2">
                <dt className="mb-1 text-xs text-muted-foreground">
                  Catatan pribadi
                </dt>
                <dd className="whitespace-pre-line text-foreground">
                  {entry.note}
                </dd>
              </div>
            ) : null}
          </dl>
        ) : (
          <p className="text-muted-foreground">
            Tidak ada catatan check-in pada tanggal ini (belum diisi / tidak
            diketahui).
          </p>
        )}

        <div>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={onBackToToday}
          >
            Isi check-in hari ini ({formatDateId(localToday)})
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Protected Nyala daily check-in workspace (`WBS 2.4`, `PRD F03`, `TDD 5.1`,
 * `D-028` no hide_streak toggle in P0).
 */
export function NyalaWorkspace() {
  const session = useSession();
  const enabled = session.status === "masuk" && Boolean(session.userId);

  const profileQuery = useProfile(enabled ? session.userId : null);
  const summaryQuery = useRecoverySummary(session.userId, enabled);
  const localToday = summaryQuery.data?.localToday ?? null;

  const [selectedDateOverride, setSelectedDateOverride] = React.useState<
    string | null
  >(null);
  const [monthKeyOverride, setMonthKeyOverride] = React.useState<string | null>(
    null,
  );
  const [lastSavedNotice, setLastSavedNotice] = React.useState<{
    localDate: string;
    revision: number;
  } | null>(null);
  const [conflictNotice, setConflictNotice] = React.useState<{
    localDate: string;
    message: string;
  } | null>(null);

  const selectedDate = selectedDateOverride ?? localToday;
  const activeMonthKey =
    monthKeyOverride ?? (localToday ? getMonthKey(localToday) : null);

  const editWindowFrom = localToday
    ? shiftIsoDate(localToday, -EDIT_WINDOW_DAYS)
    : null;

  const editWindowQuery = useRecoveryCheckins(
    session.userId,
    editWindowFrom,
    localToday,
    Boolean(enabled && localToday),
  );

  const monthBounds = activeMonthKey ? getMonthBounds(activeMonthKey) : null;
  const monthCheckinsQuery = useRecoveryCheckins(
    session.userId,
    monthBounds?.from ?? null,
    monthBounds?.to ?? null,
    Boolean(enabled && monthBounds),
  );

  const entriesByDate = React.useMemo(() => {
    const map = new Map<string, CheckinEntry>();
    for (const item of monthCheckinsQuery.data ?? []) {
      map.set(item.localDate, item);
    }
    for (const item of editWindowQuery.data ?? []) {
      map.set(item.localDate, item);
    }
    return map;
  }, [monthCheckinsQuery.data, editWindowQuery.data]);

  if (session.loading || (enabled && summaryQuery.isLoading)) {
    return (
      <div className="flex flex-col gap-4">
        <LoadingState label="Memuat catatan Nyala..." />
      </div>
    );
  }

  if (!enabled) {
    return (
      <ErrorState
        title="Sesi akun belum aktif"
        description="Masuk ke akunmu terlebih dahulu untuk membuka dan mencatat check-in harian Nyala."
      />
    );
  }

  if (summaryQuery.isError || !summaryQuery.data || !localToday || !selectedDate || !activeMonthKey) {
    const mapped = mapApiErrorToUiCopy(summaryQuery.error);
    const forbidden =
      summaryQuery.error instanceof ApiClientError &&
      summaryQuery.error.status === 403;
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
              ? "Check-in Nyala belum aktif untuk akun ini"
              : mapped.title
          }
          description={
            forbidden
              ? "Pastikan akun pemulihan Anda sudah aktif dan persetujuan Ketentuan serta Privasi sudah diberikan."
              : mapped.description
          }
          requestId={mapped.requestId}
          onRetry={
            mapped.canRetry ? () => void summaryQuery.refetch() : undefined
          }
          secondaryAction={secondaryAction}
        />
      </div>
    );
  }

  const summary = summaryQuery.data;
  const selectedEntry = entriesByDate.get(selectedDate) ?? null;
  const canEditSelected = isWithinEditWindow(selectedDate, localToday);

  const handleSelectDate = (isoDate: string) => {
    setSelectedDateOverride(isoDate);
    setMonthKeyOverride(getMonthKey(isoDate));
    setLastSavedNotice(null);
    setConflictNotice(null);
  };

  const savedNoticeRevision =
    lastSavedNotice?.localDate === selectedDate
      ? lastSavedNotice.revision
      : null;
  const activeConflictNotice =
    conflictNotice?.localDate === selectedDate ? conflictNotice.message : null;

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      <div className="dash-card-enter">
        <PageHeader
          title="Nyala · Check-in Harian"
          description="Catat rutinitas, pemicu harian, dan pencapaian kumulatifmu tanpa hukuman saat kekambuhan."
        />
      </div>

      <StreakSummary
        summary={summary}
        hideStreak={Boolean(profileQuery.data?.hideStreak)}
      />

      <div className="grid min-w-0 gap-5 sm:gap-6 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:items-stretch">
        <div className="order-2 flex min-w-0 flex-col gap-5 lg:order-none lg:col-span-7 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          {canEditSelected ? (
            editWindowQuery.isLoading ? (
              <LoadingState label="Memuat catatan 7 hari terakhir..." />
            ) : editWindowQuery.isError ? (
              (() => {
                const editMapped = mapApiErrorToUiCopy(editWindowQuery.error);
                return (
                  <ErrorState
                    tone={editMapped.variant}
                    eyebrow={editMapped.eyebrow}
                    title={editMapped.title}
                    description={editMapped.description}
                    requestId={editMapped.requestId}
                    onRetry={
                      editMapped.canRetry
                        ? () => void editWindowQuery.refetch()
                        : undefined
                    }
                    secondaryAction={
                      editMapped.isAuthExpired
                        ? {
                            label: "Masuk kembali",
                            href: "/login?sesi=kedaluwarsa",
                          }
                        : editMapped.showJedaShortcut
                          ? { label: "Buka Jeda", href: "/jeda" }
                          : undefined
                    }
                  />
                );
              })()
            ) : (
              <CheckinForm
                key={`${selectedDate}:${selectedEntry?.revision ?? 0}`}
                userId={session.userId}
                selectedDate={selectedDate}
                localToday={localToday}
                existingEntry={selectedEntry}
                savedNoticeRevision={savedNoticeRevision}
                conflictNotice={activeConflictNotice}
                onConflict={(message) =>
                  setConflictNotice({ localDate: selectedDate, message })
                }
                onSaved={(saved) => {
                  setConflictNotice(null);
                  setLastSavedNotice({
                    localDate: selectedDate,
                    revision: saved.revision,
                  });
                }}
              />
            )
          ) : (
            <ReadOnlyCheckinCard
              localDate={selectedDate}
              localToday={localToday}
              entry={selectedEntry}
              onBackToToday={() => handleSelectDate(localToday)}
            />
          )}
        </div>

        <div className="order-1 flex min-w-0 flex-col gap-5 lg:order-none lg:col-span-5 lg:col-start-8 lg:row-start-1">
          <RecoveryCalendar
            monthKey={activeMonthKey}
            localToday={localToday}
            selectedDate={selectedDate}
            entriesByDate={entriesByDate}
            summary={summary}
            isLoading={monthCheckinsQuery.isLoading || editWindowQuery.isLoading}
            errorMessage={
              monthCheckinsQuery.isError
                ? "Riwayat bulan ini gagal dimuat dari server."
                : null
            }
            onRetry={() => void monthCheckinsQuery.refetch()}
            onSelectDate={handleSelectDate}
            onChangeMonth={setMonthKeyOverride}
          />
        </div>

        <div className="order-3 flex min-w-0 flex-col lg:order-none lg:col-span-5 lg:col-start-8 lg:row-start-2 lg:h-full">
          <MilestonesPanel
            milestones={summary.milestones}
            totalCheckins={summary.totalCheckins}
          />
        </div>
      </div>
    </div>
  );
}
