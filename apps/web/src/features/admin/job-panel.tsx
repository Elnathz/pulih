"use client";

import * as React from "react";
import { Briefcase } from "lucide-react";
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

  const items = React.useMemo(
    () => jobs.data?.pages.flatMap((page) => page.items) ?? [],
    [jobs.data],
  );

  return (
    <section className="flex flex-col gap-4" aria-label="Tinjau pekerjaan">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-foreground">Pekerjaan</h2>
        <p className="text-sm text-muted-foreground">
          Tinjau pekerjaan yang diajukan mitra. Pekerjaan baru bisa diambil
          setelah disetujui dan pendanaannya sesuai aturan.
        </p>
      </div>

      {notice ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-secondary p-4 text-sm text-secondary-foreground"
          role="status"
        >
          <span>{notice}</span>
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

      <div className="flex flex-col gap-1.5 sm:max-w-xs">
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
        <ul className="flex list-none flex-col gap-3">
          {items.map((job) => (
            <li key={job.id}>
              <article className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-foreground">
                    {job.title}
                  </span>
                  <Badge variant="outline">{jobStatusLabel(job.status)}</Badge>
                  <Badge variant="secondary">
                    {fundingStatusLabel(job.fundingStatus)}
                  </Badge>
                  {job.demoOnly ? <Badge variant="secondary">Demo</Badge> : null}
                  <span className="ml-auto text-xs text-muted-foreground">
                    {formatDateTimeId(job.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {job.partner.displayName} · {formatIdr(job.rewardIdr)} · kuota{" "}
                  {job.claimedCount}/{job.quota}
                </p>
                <p className="text-xs text-muted-foreground">
                  Tenggat {formatDateTimeId(job.deadlineAt)} · ID pekerjaan:{" "}
                  <span className="font-mono">{job.id}</span>
                </p>
                {job.reviewReasonCode ? (
                  <p className="text-xs text-muted-foreground">
                    Alasan terakhir: {karyaReasonLabel(job.reviewReasonCode)}
                    {job.reviewNote ? ` · ${job.reviewNote}` : ""}
                  </p>
                ) : null}
                {job.status === "REVIEW" ? (
                  <div className="border-t border-border pt-3">
                    <Button
                      type="button"
                      size="sm"
                      className="min-h-11"
                      onClick={() => {
                        decide.reset();
                        setTarget(job);
                      }}
                    >
                      Tinjau pekerjaan
                    </Button>
                  </div>
                ) : null}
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
        onClose={() => setTarget(null)}
        submitting={decide.isPending}
        errorMessage={decide.isError ? adminErrorMessage(decide.error) : null}
        onSubmit={(input) => {
          if (!target) return;
          decide.mutate(
            { jobId: target.id, ...input },
            {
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
  onClose: () => void;
  submitting: boolean;
  errorMessage: string | null;
  onSubmit: (input: {
    decision: AdminJobDecision;
    reasonCode: KaryaReasonCode;
    fundingStatus?: JobFundingStatus;
    note?: string;
  }) => void;
}

function JobDecisionDialog({
  job,
  onClose,
  submitting,
  errorMessage,
  onSubmit,
}: JobDecisionDialogProps) {
  const [decision, setDecision] = React.useState<AdminJobDecision>("APPROVE");
  const [reasonCode, setReasonCode] = React.useState<KaryaReasonCode>(
    "FUNDING_VERIFIED",
  );
  const [note, setNote] = React.useState("");

  const requiredFunding: JobFundingStatus =
    job?.demoOnly === false ? "CONFIRMED" : "SANDBOX_FUNDED";
  const reasons = reasonsFor(decision);
  const noteTooLong = note.length > JOB_NOTE_MAX_LENGTH;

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
              ? `${job.title} · ${job.partner.displayName}. Pendanaan wajib ${fundingStatusLabel(requiredFunding).toLowerCase()} untuk pekerjaan ${job.demoOnly ? "demo" : "nyata"}.`
              : "Pilih keputusan untuk pekerjaan ini."}
          </DialogDescription>
        </div>

        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (noteTooLong) return;
            onSubmit({
              decision,
              reasonCode,
              ...(decision === "APPROVE" ? { fundingStatus: requiredFunding } : {}),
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
              disabled={submitting || noteTooLong}
            >
              {submitting ? "Menyimpan..." : "Simpan keputusan"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}