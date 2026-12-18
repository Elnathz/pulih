"use client";

import * as React from "react";
import Image from "next/image";
import { ArrowRight, Briefcase, CheckCircle2 } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldMessage } from "@/components/ui/field-message";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { JobCover } from "@/features/karya/job-cover";
import { jobCoverPath, useKaryaImageQuery } from "@/features/karya/karya-image";
import { partnerOrganizationName } from "@/features/karya/constants";
import { ApiClientError } from "@/lib/api/client";
import { formatDateTimeId, formatIdr } from "@/lib/format";
import { adminErrorMessage, useAdminJobs, useDecideJob } from "./admin-api";
import {
  JOB_NOTE_MAX_LENGTH,
  JOB_STATUS_OPTIONS,
  KARYA_REASONS,
  fundingStatusLabel,
  jobStatusLabel,
  karyaReasonLabel,
  type AdminJobDecision,
  type JobFundingStatus,
  type KaryaJob,
  type KaryaReasonCode,
} from "./constants";

const APPROVE_REASONS = KARYA_REASONS.filter((reason) =>
  ["FUNDING_VERIFIED", "OTHER"].includes(reason.value),
);

const REQUEST_REASONS = KARYA_REASONS.filter((reason) =>
  ["TERMS_INCOMPLETE", "DEADLINE_INVALID", "FUNDING_MISSING", "OTHER"].includes(
    reason.value,
  ),
);

const CANCEL_REASONS = KARYA_REASONS.filter((reason) =>
  ["POLICY_VIOLATION", "PARTNER_SUSPENDED", "PARTNER_CLOSED", "OTHER"].includes(
    reason.value,
  ),
);

function reasonsFor(decision: AdminJobDecision) {
  if (decision === "APPROVE") return APPROVE_REASONS;
  if (decision === "REQUEST_CHANGES") return REQUEST_REASONS;
  return CANCEL_REASONS;
}

/**
 * Job review (`GET /admin/jobs`, `POST /admin/jobs/:id/decision`, WBS 3.4.2).
 * Approving a demo job must use sandbox funding; a real job must use confirmed
 * funding (`assertFundingPublishInvariant`). The dialog only offers the valid
 * option so a moderator cannot pick a combination the API rejects.
 */
export function JobPanel({ userId }: { userId: string | null }) {
  const [status, setStatus] = React.useState("REVIEW");
  const [target, setTarget] = React.useState<KaryaJob | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const jobs = useAdminJobs(userId, status);
  const decide = useDecideJob(userId);
  const staleReview = decide.error instanceof ApiClientError && decide.error.status === 409;

  const items = React.useMemo(
    () => jobs.data?.pages.flatMap((page) => page.items) ?? [],
    [jobs.data],
  );

  return (
    <section className="flex flex-col gap-4" aria-label="Tinjau pekerjaan">
      {notice ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-secondary p-4 text-sm text-secondary-foreground"
          role="status"
        >
          <span className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{notice}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-11"
            onClick={() => setNotice(null)}
          >
            Tutup
          </Button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">Antrean pekerjaan</h2>
          <p className="mt-1 text-sm text-muted-foreground">Periksa kriteria dan pendanaan sebelum pekerjaan dibuka.</p>
        </div>
        <div className="flex w-full flex-col gap-1.5 sm:w-52">
          <label htmlFor="job-status" className="text-sm font-medium text-foreground">
            Status
          </label>
          <Select
            id="job-status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            {JOB_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {jobs.isLoading ? (
        <LoadingState label="Memuat pekerjaan..." rows={2} />
      ) : jobs.isError ? (
        <ErrorState
          title="Daftar pekerjaan gagal dimuat"
          description={adminErrorMessage(jobs.error)}
          onRetry={() => void jobs.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-5 w-5" aria-hidden="true" />}
          title="Tidak ada pekerjaan"
          description="Belum ada pekerjaan dengan status ini."
        />
      ) : (
        <ul className="grid gap-3">
          {items.map((job) => (
            <li key={job.id}>
              <article className="group grid min-w-0 gap-4 rounded-2xl border border-border/65 bg-card p-4 shadow-[0_12px_26px_-14px_rgba(24,71,53,0.14)] transition-[border-color,box-shadow] duration-200 hover:border-primary/40 hover:shadow-[var(--card-shadow)] focus-within:border-primary/55 motion-reduce:transition-none lg:grid-cols-[8rem_minmax(0,1fr)] lg:p-5">
                <div className="flex min-w-0 items-start gap-3 lg:contents">
                  <div className="relative h-12 w-[4.5rem] shrink-0 overflow-hidden rounded-md bg-secondary sm:h-16 sm:w-24 lg:row-span-2 lg:h-full lg:min-h-24 lg:w-full">
                    <JobCover job={job} userId={userId} sizes="(min-width: 1024px) 128px, 96px"
                      className="motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.04]" />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-x-4 gap-y-1.5">
                    <div className="min-w-0">
                      <h3 className="break-words text-base font-semibold leading-snug text-foreground">{job.title}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{partnerOrganizationName({ ...job.partner, demoOnly: job.demoOnly })}</p>
                    </div>
                    <Badge variant={job.status === "REVIEW" ? "secondary" : "outline"}>{jobStatusLabel(job.status)}</Badge>
                  </div>
                </div>
                <div className="flex min-w-0 flex-col gap-3 border-t border-border/70 pt-3">
                  <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
                    <dl className="grid min-w-0 flex-1 basis-80 grid-cols-2 gap-x-3 gap-y-2 text-sm sm:grid-cols-4">
                      <div><dt className="text-xs text-muted-foreground">Nominal</dt><dd className="tabular-nums">{formatIdr(job.rewardIdr)}</dd></div>
                      <div><dt className="text-xs text-muted-foreground">Kuota terisi</dt><dd className="tabular-nums">{job.claimedCount}/{job.quota}</dd></div>
                      <div><dt className="text-xs text-muted-foreground">Tenggat</dt><dd>{formatDateTimeId(job.deadlineAt)}</dd></div>
                      <div><dt className="text-xs text-muted-foreground">Pendanaan</dt><dd>{fundingStatusLabel(job.fundingStatus)}</dd></div>
                    </dl>
                    {job.status === "REVIEW" ? (
                      <Button
                        type="button"
                        size="sm"
                        className="min-h-11"
                        onClick={() => {
                          decide.reset();
                          setTarget(job);
                        }}
                      >
                        Tinjau pekerjaan <ArrowRight className="size-4" aria-hidden="true" />
                      </Button>
                    ) : null}
                  </div>
                  {job.reviewReasonCode ? (
                    <p className="text-xs text-muted-foreground">
                      Alasan terakhir: {karyaReasonLabel(job.reviewReasonCode)}
                      {job.reviewNote ? ` ? ${job.reviewNote}` : ""}
                    </p>
                  ) : null}
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}

      {jobs.hasNextPage ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full"
          disabled={jobs.isFetchingNextPage}
          onClick={() => void jobs.fetchNextPage()}
        >
          {jobs.isFetchingNextPage ? "Memuat..." : "Muat pekerjaan lain"}
        </Button>
      ) : null}

      <JobDecisionDialog
        key={`job-${target?.id ?? "none"}`}
        job={target}
        userId={userId}
        onClose={() => setTarget(null)}
        submitting={decide.isPending}
        errorMessage={staleReview ? "Pekerjaan berubah sejak tinjauan dibuka. Tutup dan buka kembali untuk melihat perubahan." : decide.isError ? adminErrorMessage(decide.error) : null}
        onSubmit={(input) => {
          if (!target) return;
          decide.mutate(
            { jobId: target.id, ...input },
            {
              onError: (error) => {
                if (error instanceof ApiClientError && error.status === 409) void jobs.refetch();
              },
              onSuccess: () => {
                setTarget(null);
                setNotice(
                  input.decision === "APPROVE"
                    ? "Pekerjaan disetujui dan dibuka untuk pekerja."
                    : input.decision === "REQUEST_CHANGES"
                      ? "Pekerjaan dikembalikan ke mitra untuk diperbaiki."
                      : "Pekerjaan dibatalkan.",
                );
              },
            },
          );
        }}
      />
    </section>
  );
}

interface JobDecisionDialogProps {
  job: KaryaJob | null;
  userId: string | null;
  onClose: () => void;
  submitting: boolean;
  errorMessage: string | null;
  onSubmit: (input: {
    decision: AdminJobDecision;
    reasonCode: KaryaReasonCode;
    fundingStatus?: JobFundingStatus;
    revision?: number;
    note?: string;
  }) => void;
}

function JobDecisionDialog({
  job,
  userId,
  onClose,
  submitting,
  errorMessage,
  onSubmit,
}: JobDecisionDialogProps) {
  const cover = useKaryaImageQuery(jobCoverPath(job?.id ?? ""), userId, Boolean(job?.hasCover), job?.revision);
  const [loadedCover, setLoadedCover] = React.useState<string>();
  const [failedCover, setFailedCover] = React.useState<string>();
  const [decision, setDecision] = React.useState<AdminJobDecision>("APPROVE");
  const [reasonCode, setReasonCode] = React.useState<KaryaReasonCode>(
    "FUNDING_VERIFIED",
  );
  const [note, setNote] = React.useState("");

  const requiredFunding: JobFundingStatus =
    job?.demoOnly === false ? "CONFIRMED" : "SANDBOX_FUNDED";
  const reasons = reasonsFor(decision);
  const noteTooLong = note.length > JOB_NOTE_MAX_LENGTH;
  const requiresCoverReview = Boolean(job?.hasCover) && decision === "APPROVE" && (!cover.data || loadedCover !== cover.data || failedCover === cover.data);

  return (
    <Dialog
      open={Boolean(job)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <div className="flex flex-col gap-1">
          <DialogTitle>Tinjau pekerjaan</DialogTitle>
          <DialogDescription>
            {job
              ? job.title + ". " + (job.demoOnly ? "Nominal ini tidak dibayarkan." : "Periksa komitmen pendanaan sebelum menyetujui.")
              : "Pilih keputusan untuk pekerjaan ini."}
          </DialogDescription>
        </div>

        {job && !job.hasCover && (
          <div className="relative h-28 overflow-hidden rounded-md border border-border bg-secondary">
            <JobCover job={job} userId={userId} sizes="440px" />
          </div>
        )}
        {cover.data && failedCover !== cover.data && (
          <Image src={cover.data} alt="Sampul pekerjaan" width={360} height={180} unoptimized referrerPolicy="no-referrer"
            className="h-28 w-full rounded-md border border-border object-contain" onLoad={() => setLoadedCover(cover.data)}
            onError={() => setFailedCover(cover.data)} />
        )}
        {job?.hasCover && (cover.isError || (cover.data && failedCover === cover.data)) && (
          <div role="status" className="space-y-1 text-sm text-muted-foreground">
            <p>Sampul gagal dimuat. Periksa sampul sebelum menyetujui pekerjaan.</p>
            <Button variant="outline" size="sm" type="button" className="min-h-11" onClick={() => {
              setFailedCover(undefined);
              setLoadedCover(undefined);
              void cover.refetch();
            }}>Muat ulang sampul</Button>
          </div>
        )}

        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (!job || noteTooLong || requiresCoverReview) return;
            onSubmit({
              decision,
              reasonCode,
              ...(decision === "APPROVE" ? { fundingStatus: requiredFunding, revision: job.revision } : {}),
              ...(note.trim() ? { note: note.trim() } : {}),
            });
          }}
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="job-decision" className="text-sm font-medium text-foreground">
              Keputusan
            </label>
            <Select
              id="job-decision"
              value={decision}
              onChange={(event) => {
                const next = event.target.value as AdminJobDecision;
                setDecision(next);
                setReasonCode(reasonsFor(next)[0]?.value ?? "OTHER");
              }}
            >
              <option value="APPROVE">Setujui dan buka</option>
              <option value="REQUEST_CHANGES">Minta perubahan</option>
              <option value="CANCEL">Batalkan</option>
            </Select>
          </div>

          {decision === "APPROVE" ? (
            <p className="rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
              Pendanaan yang dipakai:{" "}
              <span className="font-medium text-foreground">
                {fundingStatusLabel(requiredFunding)}
              </span>
              . Pendanaan bukan escrow dan bukan jaminan pembayaran.
            </p>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="job-reason" className="text-sm font-medium text-foreground">
              Alasan
            </label>
            <Select
              id="job-reason"
              value={reasonCode}
              onChange={(event) => setReasonCode(event.target.value as KaryaReasonCode)}
            >
              {reasons.map((reason) => (
                <option key={reason.value} value={reason.value}>
                  {reason.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="job-note" className="text-sm font-medium text-foreground">
              Catatan untuk mitra{" "}
              <span className="font-normal text-muted-foreground">(opsional)</span>
            </label>
            <Textarea
              id="job-note"
              rows={3}
              value={note}
              maxLength={JOB_NOTE_MAX_LENGTH + 50}
              aria-invalid={noteTooLong || undefined}
              aria-describedby="job-note-help"
              onChange={(event) => setNote(event.target.value)}
            />
            <FieldMessage id="job-note-help" invalid={noteTooLong}>
              {noteTooLong
                ? `Catatan maksimal ${JOB_NOTE_MAX_LENGTH} karakter.`
                : `${note.length}/${JOB_NOTE_MAX_LENGTH} karakter.`}
            </FieldMessage>
          </div>

          {errorMessage ? (
            <FieldMessage invalid role="alert">
              {errorMessage}
            </FieldMessage>
          ) : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={onClose}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant={decision === "CANCEL" ? "destructive" : "default"}
              className="min-h-11"
              disabled={submitting || noteTooLong || requiresCoverReview}
            >
              {submitting ? "Menyimpan..." : "Simpan keputusan"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}