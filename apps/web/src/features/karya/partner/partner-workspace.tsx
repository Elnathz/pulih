"use client";

import * as React from "react";
import { Briefcase, Plus } from "lucide-react";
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
import { useSession } from "@/features/auth/use-session";
import {
  assignmentStatusLabel,
  canDisputeAssignment,
  canReviewAssignment,
  canSubmitPaymentProof,
  deliverableLabel,
  formatDeadline,
  formatIdr,
  jobStatusLabel,
  partnerStatusLabel,
  reasonLabel,
  type KaryaAssignment,
  type KaryaJob,
  type KaryaReasonCode,
  type KaryaSkill,
  type PartnerProfile,
} from "../constants";
import {
  assignmentErrorMessage,
  useKaryaAssignment,
  useKaryaAssignments,
} from "../assignment-api";
import { AssignmentMessagesPanel } from "../assignment-messages-panel";
import { DisputeForm } from "../dispute-form";
import { SubmissionHistory } from "../submission-history";
import { useKaryaSkills } from "../karya-api";
import {
  partnerErrorMessage,
  useApplyPartner,
  useClosePartnerJob,
  useCreatePartnerJob,
  usePartnerJobs,
  usePartnerProfile,
  useSubmitPartnerJobReview,
  useUpdatePartnerJob,
} from "./partner-api";
import { JobEditor } from "./job-editor";
import { PartnerApplyForm } from "./partner-apply";
import { PaymentProofForm } from "./payment-proof-form";
import { ReviewDialog } from "./review-dialog";
import {
  toCreatePayload,
  toUpdatePayload,
  type JobFormValues,
} from "./partner-schema";

const CLOSE_REASONS: ReadonlyArray<{ value: KaryaReasonCode; label: string }> = [
  { value: "PARTNER_CLOSED", label: "Ditutup oleh mitra" },
  { value: "TERMS_INCOMPLETE", label: "Ketentuan pekerjaan belum lengkap" },
  { value: "DEADLINE_INVALID", label: "Tenggat tidak valid" },
  { value: "OTHER", label: "Alasan lain" },
];

interface SavedHandler {
  onSaved: (message: string) => void;
  onDone: () => void;
}

function CreateJobPanel({
  userId,
  skills,
  demoOnlyLocked,
  onSaved,
  onDone,
  onSavingChange,
}: SavedHandler & {
  userId: string | null;
  skills: readonly KaryaSkill[];
  demoOnlyLocked: boolean;
  onSavingChange: (saving: boolean) => void;
}) {
  const createJob = useCreatePartnerJob(userId);

  function submit(values: JobFormValues) {
    onSavingChange(true);
    createJob.mutate(toCreatePayload(values), {
      onSuccess: (job) => {
        onSaved(`Draf "${job.title}" dibuat. Kirim untuk ditinjau jika sudah siap.`);
        onDone();
      },
      onSettled: () => onSavingChange(false),
    });
  }

  return (
    <JobEditor
      mode="create"
      skills={skills}
      submitting={createJob.isPending}
      errorMessage={createJob.isError ? partnerErrorMessage(createJob.error) : null}
      demoOnlyLocked={demoOnlyLocked}
      onSubmit={submit}
      onCancel={onDone}
    />
  );
}

function EditJobPanel({
  userId,
  job,
  skills,
  onSaved,
  onDone,
  onSavingChange,
}: SavedHandler & {
  userId: string | null;
  job: KaryaJob;
  skills: readonly KaryaSkill[];
  onSavingChange: (saving: boolean) => void;
}) {
  const updateJob = useUpdatePartnerJob(userId, job.id);

  function submit(values: JobFormValues) {
    onSavingChange(true);
    updateJob.mutate(toUpdatePayload(values, job.revision), {
      onSuccess: (updated) => {
        onSaved(`Draf "${updated.title}" diperbarui.`);
        onDone();
      },
      onSettled: () => onSavingChange(false),
    });
  }

  return (
    <JobEditor
      mode="edit"
      job={job}
      skills={skills}
      submitting={updateJob.isPending}
      errorMessage={updateJob.isError ? partnerErrorMessage(updateJob.error) : null}
      onSubmit={submit}
      onCancel={onDone}
    />
  );
}

function PartnerJobRow({
  userId,
  job,
  locked,
  onEdit,
}: {
  userId: string | null;
  job: KaryaJob;
  /** True while this draft is open in the editor or any draft save is running. */
  locked: boolean;
  onEdit: (job: KaryaJob) => void;
}) {
  const submitReview = useSubmitPartnerJobReview(userId, job.id);
  const closeJob = useClosePartnerJob(userId, job.id);
  const [closeOpen, setCloseOpen] = React.useState(false);
  const [reasonCode, setReasonCode] =
    React.useState<KaryaReasonCode>("PARTNER_CLOSED");

  const isDraft = job.status === "DRAFT";
  const canClose = job.status === "DRAFT" || job.status === "REVIEW" || job.status === "OPEN";
  const actionError = submitReview.isError
    ? partnerErrorMessage(submitReview.error)
    : null;
  const closeError = closeJob.isError
    ? partnerErrorMessage(closeJob.error)
    : null;
  const reviewFeedback = reasonLabel(job.reviewReasonCode);
  const actionsBusy = submitReview.isPending || closeJob.isPending || locked;
  const lockNotice = locked
    ? "Selesaikan penyuntingan atau penyimpanan draf dulu sebelum mengirim untuk ditinjau atau menutup pekerjaan."
    : null;

  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="text-base font-semibold text-foreground">{job.title}</h3>
          <p className="text-xs text-muted-foreground">
            {deliverableLabel(job.deliverableType)} · {formatIdr(job.rewardIdr)} ·{" "}
            {job.claimedCount}/{job.quota} diklaim
          </p>
        </div>
        <Badge variant={isDraft ? "outline" : "secondary"}>
          {jobStatusLabel(job.status)}
        </Badge>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{job.fundingLabel}</Badge>
        {job.demoOnly ? <Badge variant="outline">Sandbox demo</Badge> : null}
        <span className="text-xs text-muted-foreground">
          Tenggat {formatDeadline(job.deadlineAt)}
        </span>
      </div>

      {reviewFeedback ? (
        <div
          className="flex flex-col gap-1 rounded-md border border-border bg-muted px-3 py-2"
          role="status"
        >
          <p className="text-xs font-medium text-foreground">
            Catatan tinjauan admin: {reviewFeedback}
          </p>
          {job.reviewNote ? (
            <p className="text-xs text-muted-foreground">{job.reviewNote}</p>
          ) : null}
        </div>
      ) : null}

      <p className="rounded-md border border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
        {job.nonEscrowNotice}
      </p>

      {actionError ? (
        <FieldMessage invalid role="alert">
          {actionError}
        </FieldMessage>
      ) : null}

      {isDraft || canClose ? (
        <div className="flex flex-wrap gap-2 border-t border-border pt-2">
          {isDraft ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => onEdit(job)}
                disabled={actionsBusy}
              >
                Sunting draf
              </Button>
              <Button
                type="button"
                size="sm"
                className="min-h-11"
                disabled={actionsBusy}
                onClick={() => submitReview.mutate()}
              >
                {submitReview.isPending ? "Mengirim..." : "Kirim untuk ditinjau"}
              </Button>
            </>
          ) : null}
          {canClose ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-11"
              disabled={actionsBusy}
              onClick={() => {
                closeJob.reset();
                setCloseOpen(true);
              }}
            >
              Tutup pekerjaan
            </Button>
          ) : null}
          {lockNotice ? (
            <p className="w-full text-xs text-muted-foreground">{lockNotice}</p>
          ) : null}
        </div>
      ) : null}

      <Dialog open={closeOpen} onOpenChange={setCloseOpen}>
        <DialogContent>
          <DialogTitle>Tutup pekerjaan</DialogTitle>
          <DialogDescription>
            Pekerjaan yang sudah terbuka akan berstatus ditutup, sedangkan draf
            atau yang sedang ditinjau akan dibatalkan. Tindakan ini tidak
            menghapus salinan pekerjaan yang sudah diambil.
          </DialogDescription>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={`close-reason-${job.id}`}
              className="text-sm font-medium text-foreground"
            >
              Alasan
            </label>
            <Select
              id={`close-reason-${job.id}`}
              value={reasonCode}
              onChange={(event) =>
                setReasonCode(event.target.value as KaryaReasonCode)
              }
            >
              {CLOSE_REASONS.map((reason) => (
                <option key={reason.value} value={reason.value}>
                  {reason.label}
                </option>
              ))}
            </Select>
          </div>
          {closeError ? (
            <FieldMessage invalid role="alert">
              {closeError}
            </FieldMessage>
          ) : null}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => setCloseOpen(false)}
              disabled={closeJob.isPending}
            >
              Batal
            </Button>
            <Button
              type="button"
              className="min-h-11"
              disabled={closeJob.isPending}
              onClick={() =>
                closeJob.mutate(
                  { reasonCode },
                  { onSuccess: () => setCloseOpen(false) },
                )
              }
            >
              {closeJob.isPending ? "Menutup..." : "Tutup pekerjaan"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </article>
  );
}

function PendingPartnerNotice({ profile }: { profile: PartnerProfile }) {
  const feedback = reasonLabel(profile.reviewReasonCode);
  return (
    <div
      className="flex flex-col gap-1 rounded-lg border border-border bg-muted p-4"
      role="status"
    >
      <p className="text-sm font-medium text-foreground">
        {profile.displayName} · {partnerStatusLabel(profile.status)}
      </p>
      <p className="text-sm text-muted-foreground">
        {profile.status === "PENDING"
          ? "Pendaftaran mitra sedang ditinjau admin. Kamu belum bisa memasang pekerjaan sampai profil ini diverifikasi."
          : "Akun mitra sedang ditangguhkan, jadi pemasangan pekerjaan ditutup. Hubungi admin bila menurutmu ini keliru."}
      </p>
      {feedback ? (
        <p className="text-sm text-muted-foreground">Catatan admin: {feedback}</p>
      ) : null}
    </div>
  );
}

function IncomingAssignmentRow({
  assignment,
  userId,
  onNoticed,
}: {
  assignment: KaryaAssignment;
  userId: string | null;
  onNoticed: (message: string) => void;
}) {
  // `GET /karya/assignments` omits `submissions`, `payment`, and `disputes`
  // (`toAssignmentDto(row, false)`), so the row must read the detail endpoint
  // before it can show the trail or offer review/payment actions.
  const [chatOpen, setChatOpen] = React.useState(false);
  const detailQuery = useKaryaAssignment(userId, assignment.id);
  const detail = detailQuery.data ?? null;
  const current = detail ?? assignment;
  const needsReview = canReviewAssignment(current);
  const needsProof = canSubmitPaymentProof(current);

  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="text-base font-semibold text-foreground">
            {assignment.titleSnapshot}
          </h3>
          <p className="text-xs text-muted-foreground">
            Pekerja {assignment.workerUsername} ·{" "}
            {formatIdr(assignment.rewardSnapshot)}
          </p>
        </div>
        <Badge variant="secondary">
          {assignmentStatusLabel(current.status)}
        </Badge>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span>Tenggat {formatDeadline(assignment.deadlineSnapshot)}</span>
        <span>
          Revisi {assignment.revisionsUsed}/{assignment.revisionLimitSnapshot}
        </span>
        {current.payment ? (
          <span>Pembayaran {formatIdr(current.payment.amountIdr)}</span>
        ) : null}
      </div>

      {detailQuery.isLoading ? (
        <LoadingState label="Memuat detail hasil..." rows={2} />
      ) : detailQuery.isError ? (
        <ErrorState
          title="Detail hasil gagal dimuat"
          description={assignmentErrorMessage(detailQuery.error)}
          onRetry={() => void detailQuery.refetch()}
        />
      ) : (
        <SubmissionHistory assignment={current} perspective="partner" />
      )}

      {needsReview || canDisputeAssignment(current) ? (
        <div className="flex flex-wrap items-start gap-2 border-t border-border pt-2">
          {needsReview ? (
            <ReviewDialog
              assignment={current}
              userId={userId}
              onReviewed={onNoticed}
            />
          ) : null}
          {canDisputeAssignment(current) ? (
            <DisputeForm
              assignment={current}
              userId={userId}
              onOpened={onNoticed}
            />
          ) : null}
        </div>
      ) : null}

      {needsProof ? (
        <div className="flex flex-col gap-2 border-t border-border pt-2">
          <h4 className="text-sm font-semibold text-foreground">
            Kirim bukti pembayaran
          </h4>
          <PaymentProofForm
            assignment={current}
            userId={userId}
            onSubmitted={onNoticed}
          />
        </div>
      ) : null}

      <div className="flex flex-col gap-3 border-t border-border pt-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 w-fit"
          aria-expanded={chatOpen}
          onClick={() => setChatOpen((prev) => !prev)}
        >
          {chatOpen ? "Tutup diskusi" : "Diskusi tugas"}
        </Button>
        {chatOpen ? (
          <AssignmentMessagesPanel
            assignmentId={current.id}
            assignmentStatus={current.status}
            userId={userId}
            headingLevel="h4"
          />
        ) : null}
      </div>
    </article>
  );
}

/**
 * Partner "Hasil masuk" panel (`WBS 4.6`, PRD F04). Lists assignments from the
 * partner's own jobs; the API scopes `roleView=PARTNER` to this profile.
 */
function IncomingResultsPanel({
  userId,
  enabled,
  onNoticed,
}: {
  userId: string | null;
  enabled: boolean;
  onNoticed: (message: string) => void;
}) {
  const assignmentsQuery = useKaryaAssignments(
    userId,
    { roleView: "PARTNER" },
    enabled,
  );

  const assignments = React.useMemo(
    () => assignmentsQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [assignmentsQuery.data],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-foreground">Hasil masuk</h2>
        <p className="text-sm text-muted-foreground">
          Tinjau hasil pekerja, minta revisi bila perlu, lalu kirim bukti
          pembayaran setelah menyetujui.
        </p>
      </div>

      {assignmentsQuery.isLoading ? (
        <LoadingState label="Memuat hasil masuk..." rows={3} />
      ) : assignmentsQuery.isError ? (
        <ErrorState
          title="Hasil masuk gagal dimuat"
          description={partnerErrorMessage(assignmentsQuery.error)}
          onRetry={() => void assignmentsQuery.refetch()}
        />
      ) : assignments.length === 0 ? (
        <EmptyState
          title="Belum ada hasil masuk"
          description="Hasil pekerja muncul di sini setelah mereka mengirim pekerjaan dari tugas yang kamu pasang."
        />
      ) : (
        <ul className="flex list-none flex-col gap-4">
          {assignments.map((assignment) => (
            <li key={assignment.id} className="min-w-0">
              <IncomingAssignmentRow
                assignment={assignment}
                userId={userId}
                onNoticed={onNoticed}
              />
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
          {assignmentsQuery.isFetchingNextPage ? "Memuat..." : "Muat hasil lain"}
        </Button>
      ) : null}
    </div>
  );
}

/**
 * Partner workspace (`WBS 4.5.2`, PRD F04). Draft-only job editing, manual admin
 * review, and read-only funding labels. Nothing here touches worker recovery,
 * health, or finance data (`AGENTS 9`).
 */
export function PartnerWorkspace() {
  const session = useSession();
  const userId = session.userId;
  const enabled = session.status === "masuk" && Boolean(userId);

  const profileQuery = usePartnerProfile(userId, enabled);
  const profile = profileQuery.data ?? null;
  const verified = profile?.status === "VERIFIED";

  const skillsQuery = useKaryaSkills(userId, enabled);
  const jobsQuery = usePartnerJobs(userId, enabled && verified);
  const applyPartner = useApplyPartner(userId);

  const [editor, setEditor] = React.useState<
    { mode: "create" } | { mode: "edit"; job: KaryaJob } | null
  >(null);
  /**
   * True while a draft create/update is in flight. Kept in the workspace so
   * other drafts cannot be opened mid-save: switching editors while the first
   * `PATCH` is still running used to unlock the row that was being saved.
   */
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  const jobs = jobsQuery.data ?? [];
  const editingJobId = editor?.mode === "edit" ? editor.job.id : null;

  function closeEditor() {
    setEditor(null);
  }

  function handleSaved(message: string) {
    setNotice(message);
  }

  if (session.loading || profileQuery.isLoading) {
    return <LoadingState label="Menyiapkan workspace mitra..." />;
  }

  if (!enabled) {
    return (
      <ErrorState
        title="Sesi akun belum aktif"
        description="Masuk ke akunmu terlebih dahulu untuk membuka workspace mitra."
      />
    );
  }

  if (profileQuery.isError) {
    return (
      <ErrorState
        title="Profil mitra gagal dimuat"
        description={partnerErrorMessage(profileQuery.error)}
        onRetry={() => void profileQuery.refetch()}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Workspace Mitra Karya
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Pasang pekerjaan dengan tarif tetap dan kriteria jelas. Draf ditinjau
          admin sebelum tayang, dan pendanaan dikunci backend. Pulih tidak
          menahan uang atau menjadi escrow.
        </p>
      </header>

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

      {!profile ? (
        <PartnerApplyForm
          submitting={applyPartner.isPending}
          errorMessage={
            applyPartner.isError ? partnerErrorMessage(applyPartner.error) : null
          }
          onSubmit={(payload) => applyPartner.mutate(payload)}
        />
      ) : null}

      {profile && !verified ? <PendingPartnerNotice profile={profile} /> : null}

      {verified ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-foreground">Pekerjaanmu</h2>
            {!editor ? (
              <Button
                type="button"
                className="min-h-11"
                onClick={() => setEditor({ mode: "create" })}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Buat pekerjaan
              </Button>
            ) : null}
          </div>

          {editor?.mode === "create" ? (
            <CreateJobPanel
              userId={userId}
              skills={skillsQuery.data ?? []}
              demoOnlyLocked={profile?.demoOnly ?? false}
              onSaved={handleSaved}
              onDone={closeEditor}
              onSavingChange={setSaving}
            />
          ) : null}

          {editor?.mode === "edit" ? (
            <EditJobPanel
              key={`${editor.job.id}-${editor.job.revision}`}
              userId={userId}
              job={editor.job}
              skills={skillsQuery.data ?? []}
              onSaved={handleSaved}
              onDone={closeEditor}
              onSavingChange={setSaving}
            />
          ) : null}

          {jobsQuery.isLoading ? (
            <LoadingState label="Memuat pekerjaan mitra..." rows={3} />
          ) : jobsQuery.isError ? (
            <ErrorState
              title="Pekerjaan gagal dimuat"
              description={partnerErrorMessage(jobsQuery.error)}
              onRetry={() => void jobsQuery.refetch()}
            />
          ) : jobs.length === 0 ? (
            <EmptyState
              icon={<Briefcase className="h-5 w-5" aria-hidden="true" />}
              title="Belum ada pekerjaan"
              description="Buat draf pertama, lengkapi tarif dan kriteria, lalu kirim untuk ditinjau admin."
            />
          ) : (
            <ul className="flex list-none flex-col gap-4">
              {jobs.map((job) => (
                <li key={job.id} className="min-w-0">
                  <PartnerJobRow
                    userId={userId}
                    job={job}
                    locked={
                      saving || editingJobId === job.id
                    }
                    onEdit={(target) => setEditor({ mode: "edit", job: target })}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {verified ? (
        <IncomingResultsPanel
          userId={userId}
          enabled={enabled}
          onNoticed={handleSaved}
        />
      ) : null}
    </div>
  );
}
