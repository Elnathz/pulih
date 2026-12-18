"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Briefcase, ChevronDown, MessageSquare, Plus } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { SoftEntrance } from "@/components/shared/soft-entrance";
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
import { getTabPanelProps, Tabs } from "@/components/ui/tabs";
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
  partnerOrganizationName,
  reasonLabel,
  type KaryaAssignment,
  type KaryaJob,
  type KaryaJobStatus,
  type KaryaReasonCode,
  type KaryaSkill,
  type PartnerProfile,
} from "../constants";
import {
  assignmentErrorMessage,
  useKaryaAssignment,
  useKaryaAssignments,
  type AssignmentStage,
} from "../assignment-api";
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
import { JobCover } from "../job-cover";
import { PartnerOverview } from "./partner-overview";
import { PartnerSettings } from "./partner-settings";
import { JobEditor } from "./job-editor";
import { JobDeadlineDialog } from "./job-deadline-dialog";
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

const JOB_FILTER_STATUSES: readonly KaryaJobStatus[] = ["OPEN", "REVIEW", "DRAFT", "CLOSED", "CANCELLED"];
const JOBS_PATH = "/partner/pekerjaan";
const RESULTS_PATH = "/partner/hasil-masuk";
const RESULT_TABS = [
  { id: "all", label: "Semua" },
  { id: "ACTIVE", label: "Berjalan" },
  { id: "REVIEW", label: "Perlu ditinjau" },
  { id: "COMPLETE", label: "Selesai" },
] as const satisfies readonly { id: "all" | AssignmentStage; label: string }[];
type ResultTab = (typeof RESULT_TABS)[number]["id"];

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
  skills: readonly KaryaSkill[] | undefined;
  demoOnlyLocked: boolean;
  onSavingChange: (saving: boolean) => void;
}) {
  const createJob = useCreatePartnerJob(userId);

  function submit(values: JobFormValues, cover?: File) {
    onSavingChange(true);
    createJob.mutate({ ...toCreatePayload(values), ...(cover ? { cover } : {}) }, {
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
      userId={userId}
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
  skills: readonly KaryaSkill[] | undefined;
  onSavingChange: (saving: boolean) => void;
}) {
  const updateJob = useUpdatePartnerJob(userId, job.id);

  function submitUpdate(input: Parameters<typeof updateJob.mutate>[0]) {
    onSavingChange(true);
    updateJob.mutate(input, {
      onSuccess: (updated) => {
        onSaved(job.status === "OPEN"
          ? `Perubahan "${updated.title}" disimpan sebagai draf. Kirim untuk ditinjau agar bisa tayang kembali.`
          : `Draf "${updated.title}" diperbarui.`);
        onDone();
      },
      onSettled: () => onSavingChange(false),
    });
  }

  const errorMessage = updateJob.isError ? partnerErrorMessage(updateJob.error) : null;
  return (
    <JobEditor
      mode="edit"
      userId={userId}
      job={job}
      skills={skills}
      submitting={updateJob.isPending}
      errorMessage={errorMessage}
      onSubmit={(values, cover) => submitUpdate({ ...toUpdatePayload(values, job.revision), ...(cover ? { cover } : {}) })}
      onCancel={onDone}
    />
  );
}

function PartnerJobRow({
  userId,
  job,
  locked,
  onEdit,
  onDeadlineSaved,
  now,
}: {
  userId: string | null;
  job: KaryaJob;
  /** True while this draft is open in the editor or any draft save is running. */
  locked: boolean;
  onEdit: (job: KaryaJob) => void;
  onDeadlineSaved: (job: KaryaJob) => void;
  now: number | null;
}) {
  const submitReview = useSubmitPartnerJobReview(userId, job.id);
  const closeJob = useClosePartnerJob(userId, job.id);
  const [closeOpen, setCloseOpen] = React.useState(false);
  const [reasonCode, setReasonCode] =
    React.useState<KaryaReasonCode>("PARTNER_CLOSED");

  const isDraft = job.status === "DRAFT";
  const canEdit = isDraft || job.status === "OPEN";
  const canClose = job.status === "DRAFT" || job.status === "REVIEW" || job.status === "OPEN";
  const expired = canClose && now !== null && Date.parse(job.deadlineAt) <= now;
  const actionError = submitReview.isError
    ? partnerErrorMessage(submitReview.error)
    : null;
  const closeError = closeJob.isError
    ? partnerErrorMessage(closeJob.error)
    : null;
  const reviewFeedback = reasonLabel(job.reviewReasonCode);
  const actionsBusy = submitReview.isPending || closeJob.isPending || locked;
  const lockNotice = locked
    ? "Selesaikan penyuntingan terlebih dahulu untuk tindakan lain."
    : null;

  return (
    <article className="flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card p-4 text-sm shadow-[var(--control-shadow)] hover:border-primary/30 hover:shadow-[var(--card-shadow)] focus-within:border-primary/30 motion-safe:transition-[border-color,box-shadow] motion-safe:duration-300 motion-safe:ease-in-out sm:p-5">
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="relative h-14 w-18 shrink-0 overflow-hidden rounded-lg bg-secondary sm:h-16 sm:w-24">
          <JobCover job={job} userId={userId} sizes="(min-width: 640px) 96px, 72px" />
        </div>
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <h3 className="min-w-0 text-base font-semibold text-foreground wrap-anywhere">{job.title}</h3>
          <Badge
            variant={job.status === "OPEN" || job.status === "REVIEW" ? "secondary" : "outline"}
            className={job.status === "REVIEW" ? "bg-amber-50 text-amber-800" : undefined}
          >
            {jobStatusLabel(job.status)}
          </Badge>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-3 border-t border-border pt-3 text-sm text-muted-foreground lg:grid-cols-4">
        <div><dt className="text-xs">Jenis hasil</dt><dd className="font-medium text-foreground">{deliverableLabel(job.deliverableType)}</dd></div>
        <div><dt className="text-xs">Pembayaran</dt><dd className="font-medium tabular-nums text-foreground">{job.demoOnly ? "Tanpa bayaran" : formatIdr(job.rewardIdr)}</dd></div>
        <div><dt className="text-xs">Kuota terisi</dt><dd className="font-medium tabular-nums text-foreground">{job.claimedCount}/{job.quota}</dd></div>
        <div>
          <dt className="text-xs">Tenggat</dt>
          <dd className="font-medium text-foreground">
            <time dateTime={job.deadlineAt}>{formatDeadline(job.deadlineAt)}</time>
            {expired && <span className="mt-1 block text-xs text-destructive">Tenggat lewat</span>}
          </dd>
        </div>
      </dl>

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

      {actionError ? (
        <FieldMessage invalid role="alert">
          {actionError}
        </FieldMessage>
      ) : null}

      {canClose ? (
        <div className="flex flex-wrap gap-1 pt-1">
          {expired && <JobDeadlineDialog job={job} userId={userId} disabled={actionsBusy} onSaved={onDeadlineSaved} />}
          {canEdit && (
            <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={() => onEdit(job)} disabled={actionsBusy}>
              {isDraft ? "Sunting draf" : "Sunting pekerjaan"}
            </Button>
          )}
          {isDraft && !expired ? (
              <Button
                type="button"
                size="sm"
                className="min-h-11"
                disabled={actionsBusy}
                onClick={() => submitReview.mutate()}
              >
                {submitReview.isPending ? "Mengirim..." : "Kirim untuk ditinjau"}
              </Button>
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
        {partnerOrganizationName(profile)} · {partnerStatusLabel(profile.status)}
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
  const detailQuery = useKaryaAssignment(userId, assignment.id);
  const detail = detailQuery.data ?? null;
  const current = detail ?? assignment;
  const needsReview = canReviewAssignment(current);
  const needsProof = canSubmitPaymentProof(current);

  return (
    <article id={`penugasan-${assignment.id}`} className={cn(
      "flex min-w-0 scroll-mt-20 flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-sm transition-[border-color,box-shadow] duration-200 hover:border-primary/40 hover:shadow-md motion-reduce:transition-none sm:p-5",
      needsReview && "border-l-4 border-l-primary",
    )}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="text-base font-semibold text-foreground">
            {assignment.titleSnapshot}
          </h3>
          <p className="text-xs text-muted-foreground">
            {assignment.workerUsername} · {assignment.demoOnlySnapshot ? "Tanpa bayaran" : formatIdr(assignment.rewardSnapshot)}
          </p>
        </div>
        <span className={cn("text-sm font-semibold", needsReview ? "text-primary" : "text-muted-foreground")}>
          {assignmentStatusLabel(current.status)}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span>Tenggat {formatDeadline(assignment.deadlineSnapshot)}</span>
        <span>
          Revisi {current.revisionsUsed}/{current.revisionLimitSnapshot}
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
      ) : current.submissions?.length ? (
        <details className="group rounded-lg border border-border bg-muted/40 px-3">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium">
            Lihat riwayat kiriman
            <ChevronDown className="size-4 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
          </summary>
          <div className="pb-3">
            <SubmissionHistory assignment={current} perspective="partner" />
          </div>
        </details>
      ) : (
        <p className="text-sm text-muted-foreground">Belum ada kiriman dari pekerja.</p>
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

      <div className="flex flex-wrap gap-2 border-t border-border pt-2">
        <Button asChild variant="outline" size="sm" className="min-h-11 w-fit">
          <Link href={`/partner/chat/${current.id}`}>
            <MessageSquare aria-hidden="true" /> Diskusi tugas
          </Link>
        </Button>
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
  tab,
  onTabChange,
  assignments,
  assignmentsQuery,
  onNoticed,
}: {
  userId: string | null;
  tab: ResultTab;
  onTabChange: (tab: ResultTab) => void;
  assignments: KaryaAssignment[];
  assignmentsQuery: ReturnType<typeof useKaryaAssignments>;
  onNoticed: (message: string) => void;
}) {
  return (
    <Tabs items={RESULT_TABS} value={tab} idPrefix="hasil-masuk" onValueChange={(id) => onTabChange(id as ResultTab)} className="gap-0 [&>button]:px-2.5 sm:[&>button]:px-4">
      {RESULT_TABS.filter(({ id }) => id !== tab).map(({ id }) => (
        <div key={id} {...getTabPanelProps("hasil-masuk", id, false)} />
      ))}
      <div {...getTabPanelProps("hasil-masuk", tab, true)} className="flex flex-col gap-4">
      {assignmentsQuery.isLoading ? (
        <LoadingState label="Memuat hasil masuk..." rows={3} />
      ) : assignmentsQuery.isLoadingError ? (
        <ErrorState
          title="Hasil masuk gagal dimuat"
          description={partnerErrorMessage(assignmentsQuery.error)}
          onRetry={() => void assignmentsQuery.refetch()}
        />
      ) : assignments.length === 0 ? (
        <EmptyState
          title={tab !== "all" ? "Tidak ada hasil di tab ini" : "Belum ada hasil masuk"}
          description={tab !== "all"
            ? "Pilih status lain atau lihat semua hasil."
            : "Tugas muncul di sini setelah diambil pekerja. Kiriman baru bisa dilihat di Perlu ditinjau."}
          action={tab !== "all" && (
            <Button type="button" variant="outline" onClick={() => onTabChange("all")}>
              Lihat semua hasil
            </Button>
          )}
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

      {assignmentsQuery.isFetchNextPageError && (
        <FieldMessage invalid role="alert">Hasil berikutnya gagal dimuat. Coba lagi.</FieldMessage>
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
    </Tabs>
  );
}

/**
 * Partner workspace (`WBS 4.5.2`, PRD F04). Draft-only job editing, manual admin
 * review, and read-only funding labels. Nothing here touches worker recovery,
 * health, or finance data (`AGENTS 9`).
 */
export function PartnerWorkspaceFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <>
      <div hidden={pathname !== "/partner" && pathname !== JOBS_PATH && pathname !== RESULTS_PATH}><PartnerWorkspace /></div>
      {children}
    </>
  );
}

export function PartnerWorkspace() {
  const pathname = usePathname();
  const router = useRouter();
  const isJobs = pathname === JOBS_PATH;
  const isResults = pathname === RESULTS_PATH;
  const isHome = pathname === "/partner";
  const session = useSession();
  const userId = session.userId;
  const enabled = session.status === "masuk" && Boolean(userId);

  const profileQuery = usePartnerProfile(userId, enabled);
  const profile = profileQuery.data ?? null;
  const verified = profile?.status === "VERIFIED";

  const [jobStatus, setJobStatus] = React.useState<KaryaJobStatus | "">("");
  const [resultTab, setResultTab] = React.useState<ResultTab>("all");
  const workspaceEnabled = enabled && verified;
  const allJobsQuery = usePartnerJobs(userId, workspaceEnabled && isJobs);
  const filteredJobsQuery = usePartnerJobs(
    userId,
    workspaceEnabled && isJobs && Boolean(jobStatus),
    jobStatus || undefined,
  );
  const allAssignmentsQuery = useKaryaAssignments(
    userId,
    { roleView: "PARTNER" },
    workspaceEnabled && isResults,
  );
  const filteredAssignmentsQuery = useKaryaAssignments(
    userId,
    { roleView: "PARTNER", stage: resultTab === "all" ? undefined : resultTab },
    workspaceEnabled && isResults && resultTab !== "all",
  );
  const jobsQuery = jobStatus ? filteredJobsQuery : allJobsQuery;
  const assignmentsQuery = resultTab === "all" ? allAssignmentsQuery : filteredAssignmentsQuery;
  const applyPartner = useApplyPartner(userId);
  const [editor, setEditor] = React.useState<
    { mode: "create" } | { mode: "edit"; job: KaryaJob } | null
  >(null);
  const skillsQuery = useKaryaSkills(userId, workspaceEnabled && (isJobs || Boolean(editor)));
  /**
   * True while a draft create/update is in flight. Kept in the workspace so
   * other drafts cannot be opened mid-save: switching editors while the first
   * `PATCH` is still running used to unlock the row that was being saved.
   */
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [now, setNow] = React.useState<number | null>(null);
  React.useEffect(() => {
    if (!isJobs) return;
    const updateClock = () => setNow(Date.now());
    const refresh = window.requestAnimationFrame(updateClock);
    const timer = window.setInterval(updateClock, 30_000);
    return () => {
      window.cancelAnimationFrame(refresh);
      window.clearInterval(timer);
    };
  }, [isJobs]);
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const previousPath = React.useRef(pathname);

  React.useEffect(() => {
    if (previousPath.current !== pathname && headingRef.current) {
      headingRef.current.focus({ preventScroll: true });
      previousPath.current = pathname;
    }
  }, [pathname, profileQuery.isLoading, session.loading]);

  const jobs = jobsQuery.data?.pages.flatMap((page) => page.items) ?? [];
  const jobCount = allJobsQuery.data?.pages.reduce((total, page) => total + page.items.length, 0);
  const resultCount = allAssignmentsQuery.data?.pages.reduce((total, page) => total + page.items.length, 0);
  const assignments = React.useMemo(() => {
    const loaded = assignmentsQuery.data?.pages.flatMap((page) => page.items) ?? [];
    const inReview = (status: KaryaAssignment["status"]) =>
      status === "SUBMITTED" || status === "UNDER_REVIEW";
    return loaded.toSorted((a, b) => Number(inReview(b.status)) - Number(inReview(a.status)));
  }, [assignmentsQuery.data]);
  const editingJobId = editor?.mode === "edit" ? editor.job.id : null;

  function openCreateEditor() {
    setEditor((current) => current ?? { mode: "create" });
    if (!isJobs) router.push(JOBS_PATH);
  }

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
    <div className="flex min-w-0 flex-col gap-6">
      <SoftEntrance key={pathname}>
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <div className="min-w-0">
            <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {isJobs ? "Pekerjaan" : isResults ? "Hasil masuk" : "Dashboard"}
            </h1>
            {isHome && profile ? (
              <p className="mt-1 break-words text-sm text-muted-foreground">{partnerOrganizationName(profile)}</p>
            ) : null}
            {verified && isJobs && jobCount !== undefined && (
              <p className="mt-2 text-sm text-muted-foreground">
                <span className="font-semibold tabular-nums text-foreground">{jobCount}{allJobsQuery.hasNextPage ? "+" : ""}</span> pekerjaan terdaftar
              </p>
            )}
            {verified && isResults && resultCount !== undefined && (
              <p className="mt-2 text-sm text-muted-foreground">
                <span className="font-semibold tabular-nums text-foreground">{resultCount}{allAssignmentsQuery.hasNextPage ? "+" : ""}</span> penugasan dari pekerjaanmu
              </p>
            )}
          </div>
          {verified && (isHome || (isJobs && !editor)) && (
            <Button
              type="button"
              className="rounded-full px-5 shadow-[var(--card-shadow)] transition-[background-color,box-shadow,translate,scale] duration-300 ease-in-out hover:shadow-[var(--card-shadow-hover)] motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 motion-reduce:active:scale-100 motion-reduce:transition-none"
              onClick={openCreateEditor}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {editor ? "Lanjutkan draf" : "Buat pekerjaan"}
            </Button>
          )}
        </header>
      </SoftEntrance>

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

      {isHome && workspaceEnabled && <PartnerOverview userId={userId} />}

      {!profile ? (
        <PartnerApplyForm
          submitting={applyPartner.isPending}
          errorMessage={
            applyPartner.isError ? partnerErrorMessage(applyPartner.error) : null
          }
          onSubmit={(payload) => applyPartner.mutate(payload)}
        />
      ) : null}

      {profile && !verified ? (
        <>
          <PendingPartnerNotice profile={profile} />
          {userId && <PartnerSettings userId={userId} />}
        </>
      ) : null}

      {verified && (
        // Keep the editor and its file selection mounted while other partner routes are open.
        <div hidden={!isJobs}>
          <div className="flex flex-col gap-4">
            {isJobs && (
              <div className="w-full space-y-1.5 sm:w-56">
                <label htmlFor="partner-job-status" className="block text-sm font-medium">Status pekerjaan</label>
                <Select
                  id="partner-job-status"
                  value={jobStatus}
                  onChange={(event) => setJobStatus(event.target.value as KaryaJobStatus | "")}
                >
                  <option value="">Semua status</option>
                  {JOB_FILTER_STATUSES.map((value) => (
                    <option key={value} value={value}>{jobStatusLabel(value)}</option>
                  ))}
                </Select>
              </div>
            )}

            {editor?.mode === "create" ? (
              <CreateJobPanel
                userId={userId}
                skills={skillsQuery.data}
                demoOnlyLocked={profile?.demoOnly ?? false}
                onSaved={(message) => {
                  handleSaved(message);
                  setJobStatus((current) => current ? "DRAFT" : "");
                }}
                onDone={closeEditor}
                onSavingChange={setSaving}
              />
            ) : null}

            {editor?.mode === "edit" ? (
              <EditJobPanel
                key={`${editor.job.id}-${editor.job.revision}`}
                userId={userId}
                job={editor.job}
                skills={skillsQuery.data}
                onSaved={(message) => {
                  handleSaved(message);
                  if (editor.job.status === "OPEN") setJobStatus((current) => current ? "DRAFT" : "");
                }}
                onDone={closeEditor}
                onSavingChange={setSaving}
              />
            ) : null}

            {isJobs && <>
              {jobsQuery.isLoading ? (
                <LoadingState label="Memuat pekerjaan mitra..." rows={3} />
              ) : jobsQuery.isLoadingError ? (
                <ErrorState
                  title="Pekerjaan gagal dimuat"
                  description={partnerErrorMessage(jobsQuery.error)}
                  onRetry={() => void jobsQuery.refetch()}
                />
              ) : jobs.length === 0 ? (
                <EmptyState
                  icon={<Briefcase className="h-5 w-5" aria-hidden="true" />}
                  title={jobStatus ? "Tidak ada pekerjaan dengan status ini" : "Belum ada pekerjaan"}
                  description={jobStatus
                    ? "Pilih status lain atau lihat semua pekerjaan."
                    : "Buat draf pertama, lengkapi tarif dan kriteria, lalu kirim untuk ditinjau admin."}
                  action={jobStatus && (
                    <Button type="button" variant="outline" onClick={() => setJobStatus("")}>
                      Lihat semua pekerjaan
                    </Button>
                  )}
                />
              ) : (
                <ul className="grid gap-3">
                  {jobs.map((job) => (
                    <li key={job.id} className="min-w-0">
                      <PartnerJobRow
                        userId={userId}
                        job={job}
                        locked={saving || editingJobId === job.id}
                        now={now}
                        onDeadlineSaved={(updated) => {
                          handleSaved(`Tenggat baru "${updated.title}" sudah disimpan. Kirim draf untuk ditinjau agar pekerjaan bisa tayang kembali.`);
                          setJobStatus((current) => current ? "DRAFT" : "");
                        }}
                        onEdit={(target) => setEditor({ mode: "edit", job: target })}
                      />
                    </li>
                  ))}
                </ul>
              )}
              {jobsQuery.isFetchNextPageError && (
                <FieldMessage invalid role="alert">Pekerjaan berikutnya gagal dimuat. Coba lagi.</FieldMessage>
              )}
              {jobsQuery.hasNextPage && (
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 w-full"
                  disabled={jobsQuery.isFetchingNextPage}
                  onClick={() => void jobsQuery.fetchNextPage()}
                >
                  {jobsQuery.isFetchingNextPage ? "Memuat..." : "Muat pekerjaan lain"}
                </Button>
              )}
            </>}
          </div>
        </div>
      )}

      {verified && isResults && (
        <IncomingResultsPanel
          userId={userId}
          tab={resultTab}
          onTabChange={setResultTab}
          assignments={assignments}
          assignmentsQuery={assignmentsQuery}
          onNoticed={handleSaved}
        />
      )}
    </div>
  );
}
