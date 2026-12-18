"use client";

import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Briefcase, ChevronDown, Clock } from "lucide-react";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSession } from "@/features/auth/use-session";
import { useProfile } from "@/features/auth/profile-form";
import { assignmentErrorMessage, useKaryaAssignment } from "./assignment-api";
import { AssignmentMessagesPanel } from "./assignment-messages-panel";
import {
  assignmentStatusLabel,
  formatDeadline,
  formatIdr,
  partnerOrganizationName,
} from "./constants";
import { KaryaChatSidebar, peerInitial } from "./karya-chat-inbox";

export function AssignmentDiscussion({
  assignmentId,
  viewer,
}: {
  assignmentId: string;
  viewer: "worker" | "partner";
}) {
  const session = useSession();
  const enabled = session.status === "masuk" && Boolean(session.userId);
  const query = useKaryaAssignment(session.userId, assignmentId, enabled);
  const profile = useProfile(enabled ? session.userId : null);
  const assignment = query.data;
  const partnerView = viewer === "partner";
  const backHref = partnerView ? "/partner/chat" : "/karya/saya?tab=chat";
  const detailHref = partnerView
    ? `/partner/hasil-masuk#penugasan-${encodeURIComponent(assignmentId)}`
    : `/karya/saya/${encodeURIComponent(assignmentId)}`;

  const peerName = assignment
    ? partnerView
      ? `@${assignment.workerUsername}`
      : partnerOrganizationName(assignment.partner)
    : partnerView
      ? "Pekerja Karya"
      : "Mitra Karya";
  const peerRoleLabel = partnerView ? "Pekerja Karya" : "Mitra Karya";

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-5xl flex-col">
      <div className="flex h-[calc(100dvh-11.5rem-env(safe-area-inset-bottom))] min-h-[22rem] max-h-[50rem] w-full min-w-0 overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--card-shadow)] md:h-[calc(100dvh-8.75rem)] md:min-h-[32rem]">
        <KaryaChatSidebar
          viewer={viewer}
          activeAssignmentId={assignmentId}
          userId={enabled ? session.userId : null}
          profileId={profile.data?.id}
        />

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <header className="flex min-w-0 items-center justify-between gap-2 border-b border-border bg-card px-2 py-2 sm:px-4 sm:py-2.5">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <Button
                asChild
                variant="ghost"
                className="size-11 shrink-0 rounded-full p-0"
              >
                <Link
                  href={backHref}
                  aria-label="Kembali ke daftar chat"
                >
                  <ArrowLeft aria-hidden="true" className="size-5" />
                </Link>
              </Button>

              <span
                aria-hidden="true"
                className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
              >
                {peerInitial(peerName)}
              </span>

              <div className="min-w-0">
                <h1 className="truncate text-sm font-semibold text-foreground sm:text-base">
                  {peerName}
                </h1>
                <p className="truncate text-xs text-muted-foreground">
                  {peerRoleLabel}
                </p>
              </div>
            </div>

            {assignment && (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="min-h-11 shrink-0 rounded-full px-3 text-xs sm:px-3.5"
              >
                <Link href={detailHref}>
                  <span>Detail tugas</span>
                  <ArrowUpRight aria-hidden="true" className="size-3.5" />
                </Link>
              </Button>
            )}
          </header>

          {session.loading || query.isLoading ? (
            <div className="flex-1 p-4">
              <LoadingState label="Membuka diskusi..." rows={3} />
            </div>
          ) : !enabled || !assignment ? (
            <div className="flex-1 p-4">
              <ErrorState
                title="Diskusi tidak bisa dibuka"
                description={
                  enabled
                    ? assignmentErrorMessage(query.error)
                    : "Masuk agar bisa membuka percakapan tugas ini."
                }
                onRetry={enabled && query.isError ? () => void query.refetch() : undefined}
              />
            </div>
          ) : (
            <>
              <details className="group border-b border-border bg-secondary/45">
                <summary className="grid min-h-11 cursor-pointer list-none grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 px-3 py-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-4">
                  <Briefcase aria-hidden="true" className="size-4 shrink-0 text-primary" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="truncate text-xs font-semibold text-foreground sm:text-sm">
                        {assignment.titleSnapshot}
                      </p>
                      <Badge variant="secondary" className="bg-card text-[11px]">
                        {assignmentStatusLabel(assignment.status)}
                      </Badge>
                    </div>
                    <p className="tabular-nums-idr mt-0.5 truncate text-[11px] text-muted-foreground sm:text-xs">
                      {formatIdr(assignment.rewardSnapshot)} · Tenggat {formatDeadline(assignment.deadlineSnapshot)} · Klik untuk lingkup tugas
                    </p>
                  </div>
                  <ChevronDown
                    className="size-4 shrink-0 text-primary motion-safe:transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <div className="max-h-52 space-y-2.5 overflow-y-auto border-t border-border/80 bg-card/85 px-3 py-3 text-xs sm:px-4 sm:text-sm">
                  <div>
                    <p className="font-semibold text-foreground">Lingkup & instruksi</p>
                    <p className="mt-1 whitespace-pre-wrap wrap-anywhere leading-relaxed text-muted-foreground">
                      {assignment.instructionsSnapshot}
                    </p>
                  </div>
                  {assignment.criteriaSnapshot ? (
                    <div>
                      <p className="font-semibold text-foreground">Kriteria diterima</p>
                      <p className="mt-1 whitespace-pre-wrap wrap-anywhere leading-relaxed text-muted-foreground">
                        {assignment.criteriaSnapshot}
                      </p>
                    </div>
                  ) : null}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2">
                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock aria-hidden="true" className="size-3.5" />
                      Tenggat {formatDeadline(assignment.deadlineSnapshot)}
                    </span>
                    <Button asChild variant="link" className="min-h-11 px-0 text-xs sm:text-sm">
                      <Link href={detailHref}>
                        Buka detail tugas <ArrowUpRight aria-hidden="true" className="size-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </details>

              <AssignmentMessagesPanel
                assignmentId={assignment.id}
                assignmentStatus={assignment.status}
                userId={session.userId}
                viewerProfileId={profile.data?.id}
                embedded
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
