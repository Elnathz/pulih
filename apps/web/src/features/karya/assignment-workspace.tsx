"use client";

import * as React from "react";
import Link from "next/link";
import { Briefcase } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { getTabPanelProps, Tabs } from "@/components/ui/tabs";
import { useSession } from "@/features/auth/use-session";
import { KaryaChatInbox } from "./karya-chat-inbox";
import {
  ASSIGNMENT_STATUSES,
  assignmentStatusLabel,
  formatDeadline,
  formatIdr,
  partnerOrganizationName,
  type KaryaAssignmentStatus,
} from "./constants";
import {
  assignmentErrorMessage,
  useKaryaAssignments,
} from "./assignment-api";
import { useKaryaEarnings } from "./karya-api";

const WORKSPACE_TABS = [
  { id: "tasks", label: "Tugas" },
  { id: "chat", label: "Chat" },
] as const;

/**
 * Worker assignment list (`WBS 4.6`, PRD F04 FR-04.3). Only the worker's own
 * assignments come back; the API scopes by the authenticated profile, so the
 * `roleView` here just tells it which side to read.
 */
export function AssignmentWorkspace({
  initialTab = "tasks",
}: {
  initialTab?: "tasks" | "chat";
} = {}) {
  const session = useSession();
  const userId = session.userId;
  const enabled = session.status === "masuk" && Boolean(userId);
  const [tab, setTab] = React.useState<"tasks" | "chat">(initialTab);

  const earnings = useKaryaEarnings(userId, enabled);

  const [status, setStatus] = React.useState<KaryaAssignmentStatus | "">("");

  const assignmentsQuery = useKaryaAssignments(
    userId,
    { roleView: "WORKER", status: status || undefined },
    enabled,
  );

  const assignments = React.useMemo(
    () => assignmentsQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [assignmentsQuery.data],
  );

  if (session.loading) {
    return <LoadingState label="Menyiapkan ruang kerja Karya..." />;
  }

  if (!enabled) {
    return (
      <ErrorState
        title="Sesi akun belum aktif"
        description="Masuk ke akunmu terlebih dahulu untuk membuka tugas Karya."
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Tugas Saya di Karya"
        description="Kirim hasil, tanggapi revisi, dan konfirmasi pembayaran dari mitra. Tarif dan tenggat dikunci saat kamu mengambil pekerjaan."
      />

      <Tabs
        items={WORKSPACE_TABS}
        idPrefix="tugas-saya"
        value={tab}
        onValueChange={(next) => setTab(next === "chat" ? "chat" : "tasks")}
      >
        <div {...getTabPanelProps("tugas-saya", "tasks", tab === "tasks")} className="flex flex-col gap-6">

      {earnings.data ? (
        <dl className="rounded-lg border border-border bg-card px-4 py-3 sm:px-5" aria-label="Pendapatan Karya">
          <dt className="text-sm text-muted-foreground">Pembayaran terkonfirmasi</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums text-foreground">{formatIdr(earnings.data.confirmedIncomeIdr)}</dd>
          {earnings.data.confirmedIncomeIdr === "0" && (
            <dd className="mt-1 text-xs text-muted-foreground">Belum ada pembayaran yang kamu konfirmasi.</dd>
          )}
        </dl>
      ) : earnings.isError ? (
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground" role="status">
          Pendapatan belum dapat dimuat.
          <Button variant="ghost" type="button" onClick={() => void earnings.refetch()}>Coba lagi</Button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="assignment-status" className="text-sm font-medium text-foreground">
            Status
          </label>
          <Select
            id="assignment-status"
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as KaryaAssignmentStatus | "")
            }
          >
            <option value="">Semua status</option>
            {ASSIGNMENT_STATUSES.map((value) => (
              <option key={value} value={value}>
                {assignmentStatusLabel(value)}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {assignmentsQuery.isLoading ? (
        <LoadingState label="Memuat tugas..." rows={4} />
      ) : assignmentsQuery.isError ? (
        <ErrorState
          title="Tugas gagal dimuat"
          description={assignmentErrorMessage(assignmentsQuery.error)}
          onRetry={() => void assignmentsQuery.refetch()}
        />
      ) : assignments.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-5 w-5" aria-hidden="true" />}
          title={status ? "Tidak ada tugas dengan status ini" : "Belum ada tugas"}
          description={
            status
              ? "Coba pilih status lain atau lihat semua tugas."
              : "Ambil pekerjaan dari mitra terverifikasi di halaman Karya, lalu tugasnya muncul di sini."
          }
          action={
            status ? (
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                onClick={() => setStatus("")}
              >
                Lihat semua status
              </Button>
            ) : (
              <Button asChild variant="outline" className="min-h-11">
                <Link href="/karya">Cari pekerjaan</Link>
              </Button>
            )
          }
        />
      ) : (
        <ul className="flex list-none flex-col gap-4">
          {assignments.map((assignment) => (
            <li key={assignment.id} className="min-w-0">
              <article className="group flex min-w-0 flex-col gap-3 rounded-xl border border-border/80 bg-card p-4 shadow-[var(--card-shadow)] transition-[border-color,box-shadow] duration-200 hover:border-primary/40 hover:shadow-[var(--card-shadow-hover)] sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-col gap-1">
                    <h2 className="text-base font-semibold text-foreground">
                      {assignment.titleSnapshot}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {partnerOrganizationName({
                        displayName: assignment.partner.displayName,
                        demoOnly: assignment.demoOnlySnapshot,
                      })}
                    </p>
                  </div>
                  <Badge variant="secondary">
                    {assignmentStatusLabel(assignment.status)}
                  </Badge>
                </div>

                <div className="tabular-nums-idr flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">
                    {formatIdr(assignment.rewardSnapshot)}
                  </span>
                  <span>Tenggat {formatDeadline(assignment.deadlineSnapshot)}</span>
                  <span>
                    Revisi {assignment.revisionsUsed}/{assignment.revisionLimitSnapshot}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">
                    {assignment.demoOnlySnapshot
                      ? "Nominal tidak dibayarkan"
                      : assignment.fundingLabel}
                  </Badge>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button asChild>
                    <Link href={`/karya/saya/${assignment.id}`}>Buka detail</Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link href={`/karya/saya/${assignment.id}/diskusi`}>
                      Diskusi dengan mitra
                    </Link>
                  </Button>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}

      {assignmentsQuery.hasNextPage ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full"
          disabled={assignmentsQuery.isFetchingNextPage}
          onClick={() => void assignmentsQuery.fetchNextPage()}
        >
          {assignmentsQuery.isFetchingNextPage ? "Memuat..." : "Muat tugas lain"}
        </Button>
      ) : null}
        </div>
        <div {...getTabPanelProps("tugas-saya", "chat", tab === "chat")}>
          {tab === "chat" ? <KaryaChatInbox viewer="worker" embedded /> : null}
        </div>
      </Tabs>
    </div>
  );
}
