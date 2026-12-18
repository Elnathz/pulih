"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  PlayCircle,
  Wallet,
} from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldMessage } from "@/components/ui/field-message";
import { useSession } from "@/features/auth/use-session";
import {
  assignmentStatusLabel,
  canConfirmPayment,
  canDisputeAssignment,
  canStartAssignment,
  canSubmitAssignment,
  formatDeadline,
  formatIdr,
  latestSubmission,
  partnerOrganizationName,
  paymentStatusLabel,
  type KaryaAssignment,
} from "./constants";
import {
  assignmentErrorMessage,
  useConfirmPayment,
  useKaryaAssignment,
  useStartAssignment,
} from "./assignment-api";
import { DisputeForm } from "./dispute-form";
import { AssignmentMessagesPanel } from "./assignment-messages-panel";
import { SubmissionForm } from "./submission-form";
import { SubmissionHistory } from "./submission-history";
import { getSignedDownloadUrl } from "./upload";

interface AssignmentDetailProps {
  assignmentId: string;
}

const STATUS_NOTICE: Partial<Record<KaryaAssignment["status"], string>> = {
  SUBMITTED: "Hasilmu sudah terkirim dan sedang menunggu tinjauan mitra.",
  UNDER_REVIEW: "Mitra sedang meninjau hasilmu.",
  APPROVED: "Hasil disetujui. Mitra akan mengirim pembayaran langsung di luar Pulih.",
  AWAITING_PAYMENT: "Hasil disetujui. Tunggu bukti pembayaran dari mitra, lalu konfirmasi.",
  PROOF_SUBMITTED: "Mitra mengirim bukti pembayaran. Periksa dan konfirmasi penerimaannya.",
  PAID: "Pembayaran sudah kamu konfirmasi. Tugas ini selesai.",
  EXPIRED: "Tenggat tugas ini sudah lewat sehingga statusnya ditutup.",
  CANCELLED: "Tugas ini dibatalkan mitra atau admin.",
};

function SnapshotSummary({ assignment }: { assignment: KaryaAssignment }) {
  return (
    <dl className="grid grid-cols-2 gap-4 rounded-lg border border-border bg-card p-4 sm:grid-cols-4">
      <div className="flex flex-col gap-1">
        <dt className="text-xs text-muted-foreground">Tarif</dt>
        <dd className="text-base font-semibold text-foreground">
          {formatIdr(assignment.rewardSnapshot)}
        </dd>
      </div>
      <div className="flex flex-col gap-1">
        <dt className="flex items-center gap-1 text-xs text-muted-foreground">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          Tenggat
        </dt>
        <dd className="text-sm text-foreground">
          {formatDeadline(assignment.deadlineSnapshot)}
        </dd>
      </div>
      <div className="flex flex-col gap-1">
        <dt className="text-xs text-muted-foreground">Revisi terpakai</dt>
        <dd className="text-sm text-foreground">
          {assignment.revisionsUsed} dari {assignment.revisionLimitSnapshot}
        </dd>
      </div>
      <div className="flex flex-col gap-1">
        <dt className="text-xs text-muted-foreground">Status pembayaran</dt>
        <dd className="text-sm text-foreground">
          {assignment.payment
            ? paymentStatusLabel(assignment.payment.status)
            : "Belum ada tagihan"}
        </dd>
      </div>
      <div className="col-span-2 flex flex-col gap-1 sm:col-span-4">
        <dt className="text-xs text-muted-foreground">Komitmen pembayaran</dt>
        <dd className="text-sm text-foreground">
          {assignment.paymentCommitmentSnapshot}
        </dd>
      </div>
    </dl>
  );
}

function PaymentProofLink({
  assignmentId,
  objectKey,
}: {
  assignmentId: string;
  objectKey: string;
}) {
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function open() {
    setError(null);
    setPending(true);
    try {
      const url = await getSignedDownloadUrl(assignmentId, objectKey);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch {
      setError("Bukti pembayaran gagal dibuka. Coba lagi sebentar.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant="outline"
        className="min-h-11 w-fit"
        disabled={pending}
        onClick={() => void open()}
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        {pending ? "Membuka bukti..." : "Lihat bukti pembayaran"}
      </Button>
      {error ? (
        <FieldMessage invalid role="alert">
          {error}
        </FieldMessage>
      ) : null}
    </div>
  );
}

function ActionNotice({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      className="flex items-start gap-2 rounded-lg border border-border bg-secondary px-3 py-2 text-sm text-secondary-foreground"
      role="status"
    >
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

/**
 * Worker assignment detail (`WBS 4.6`, PRD F04 FR-04.3/FR-04.4). Every action
 * is gated on the snapshot status; the API re-checks and answers `409`/`422`
 * when the state moved on, which is surfaced instead of hidden.
 */
export function AssignmentDetail({ assignmentId }: AssignmentDetailProps) {
  const session = useSession();
  const userId = session.userId;
  const enabled = session.status === "masuk" && Boolean(userId);

  const assignmentQuery = useKaryaAssignment(userId, assignmentId, enabled);
  const startAssignment = useStartAssignment(userId);
  const confirmPayment = useConfirmPayment(userId);
  const [notice, setNotice] = React.useState<string | null>(null);

  const assignment = assignmentQuery.data;

  if (session.loading || assignmentQuery.isLoading) {
    return <LoadingState label="Memuat tugas..." rows={4} />;
  }

  if (!enabled) {
    return (
      <ErrorState
        title="Sesi akun belum aktif"
        description="Masuk ke akunmu terlebih dahulu untuk membuka tugas ini."
      />
    );
  }

  if (assignmentQuery.isError || !assignment) {
    const notFound =
      assignmentQuery.error &&
      typeof assignmentQuery.error === "object" &&
      "status" in assignmentQuery.error &&
      assignmentQuery.error.status === 404;
    return (
      <div className="flex flex-col gap-4">
        <ErrorState
          title={notFound ? "Tugas tidak ditemukan" : "Tugas gagal dimuat"}
          description={
            notFound
              ? "Tugas ini bukan milikmu atau sudah tidak tersedia."
              : assignmentErrorMessage(assignmentQuery.error)
          }
          onRetry={notFound ? undefined : () => void assignmentQuery.refetch()}
        />
        <Button asChild variant="outline" className="min-h-11 w-fit">
          <Link href="/karya/saya">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke tugas saya
          </Link>
        </Button>
      </div>
    );
  }

  const latest = latestSubmission(assignment);
  const revisionNote =
    assignment.status === "REVISION_REQUESTED" && latest?.review?.reason
      ? latest.review.reason
      : null;
  const startError = startAssignment.isError
    ? assignmentErrorMessage(startAssignment.error)
    : null;
  const confirmError = confirmPayment.isError
    ? assignmentErrorMessage(confirmPayment.error)
    : null;
  const openDispute = (assignment.disputes ?? []).find(
    (item) => item.status === "OPEN",
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Button asChild variant="ghost" className="min-h-11 -ml-2">
          <Link href="/karya/saya">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke tugas saya
          </Link>
        </Button>
      </div>

      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">
            {assignmentStatusLabel(assignment.status)}
          </Badge>
          <Badge variant="outline">
            {assignment.demoOnlySnapshot
              ? "Nominal tidak dibayarkan"
              : assignment.fundingLabel}
          </Badge>
        </div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {assignment.titleSnapshot}
        </h1>
        <p className="text-sm text-muted-foreground">
          Mitra{" "}
          <span className="font-medium text-foreground">
            {partnerOrganizationName({
              displayName: assignment.partner.displayName,
              demoOnly: assignment.demoOnlySnapshot,
            })}
          </span>
        </p>
      </header>

      <ActionNotice message={notice} />

      {STATUS_NOTICE[assignment.status] ? (
        <p
          className="rounded-lg border border-border bg-muted px-3 py-2 text-sm text-muted-foreground"
          role="status"
        >
          {STATUS_NOTICE[assignment.status]}
        </p>
      ) : null}

      {revisionNote ? (
        <div
          className="flex flex-col gap-1 rounded-lg border border-border bg-card px-3 py-2"
          role="alert"
        >
          <p className="text-sm font-medium text-foreground">Catatan revisi mitra</p>
          <p className="text-sm text-muted-foreground">{revisionNote}</p>
        </div>
      ) : null}

      {openDispute ? (
        <div
          className="flex flex-col gap-1 rounded-lg border border-border bg-card px-3 py-2"
          role="status"
        >
          <p className="text-sm font-medium text-foreground">
            Sengketa sedang ditinjau
          </p>
          <p className="text-sm text-muted-foreground">{openDispute.reason}</p>
          <p className="text-xs text-muted-foreground">
            Diajukan {formatDeadline(openDispute.createdAt)}
          </p>
        </div>
      ) : null}

      <SnapshotSummary assignment={assignment} />

      <section className="flex flex-col gap-2" aria-labelledby="tugas-instruksi">
        <h2 id="tugas-instruksi" className="text-lg font-semibold text-foreground">
          Instruksi
        </h2>
        <p className="whitespace-pre-line break-words text-sm leading-relaxed text-foreground">
          {assignment.instructionsSnapshot}
        </p>
      </section>

      <section className="flex flex-col gap-2" aria-labelledby="tugas-kriteria">
        <h2 id="tugas-kriteria" className="text-lg font-semibold text-foreground">
          Kriteria diterima
        </h2>
        <p className="whitespace-pre-line break-words text-sm leading-relaxed text-foreground">
          {assignment.criteriaSnapshot}
        </p>
      </section>

      <div className="flex items-start gap-3 rounded-lg border border-border bg-muted p-4">
        <AlertTriangle
          className="mt-0.5 h-5 w-5 shrink-0 text-foreground"
          aria-hidden="true"
        />
        <p className="text-sm text-muted-foreground">
          {assignment.demoOnlySnapshot
            ? "Nominal ini tidak dibayarkan. Tidak ada dana yang dititipkan di Pulih."
            : assignment.nonEscrowNotice}
        </p>
      </div>

      {canStartAssignment(assignment) ? (
        <section
          className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:p-5"
          aria-labelledby="tugas-mulai"
        >
          <h2 id="tugas-mulai" className="text-lg font-semibold text-foreground">
            Mulai kerjakan
          </h2>
          <p className="text-sm text-muted-foreground">
            Tandai tugas ini sudah mulai dikerjakan supaya mitra melihat
            progresnya. Kamu tetap bisa langsung mengirim hasil.
          </p>
          {startError ? (
            <FieldMessage invalid role="alert">
              {startError}
            </FieldMessage>
          ) : null}
          <Button
            type="button"
            className="min-h-11 w-fit"
            disabled={startAssignment.isPending}
            onClick={() =>
              startAssignment.mutate(assignment.id, {
                onSuccess: () => setNotice("Tugas ditandai sedang dikerjakan."),
              })
            }
          >
            <PlayCircle className="h-4 w-4" aria-hidden="true" />
            {startAssignment.isPending ? "Memproses..." : "Mulai kerjakan"}
          </Button>
        </section>
      ) : null}

      {canSubmitAssignment(assignment) ? (
        <section
          className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:p-5"
          aria-labelledby="tugas-kirim"
        >
          <h2 id="tugas-kirim" className="text-lg font-semibold text-foreground">
            {assignment.status === "REVISION_REQUESTED"
              ? "Kirim perbaikan"
              : "Kirim hasil"}
          </h2>
          <SubmissionForm
            key={`${assignment.id}-${assignment.status}-${assignment.revisionsUsed}`}
            assignment={assignment}
            userId={userId}
            onSubmitted={(message) => setNotice(message)}
          />
        </section>
      ) : null}

      {canConfirmPayment(assignment) ? (
        <section
          className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:p-5"
          aria-labelledby="tugas-konfirmasi"
        >
          <h2 id="tugas-konfirmasi" className="text-lg font-semibold text-foreground">
            Konfirmasi pembayaran
          </h2>
          <p className="text-sm text-muted-foreground">
            Mitra menyatakan sudah mengirim{" "}
            {assignment.payment
              ? formatIdr(assignment.payment.amountIdr)
              : formatIdr(assignment.rewardSnapshot)}{" "}
            langsung ke rekeningmu. Konfirmasi hanya setelah uangnya benar-benar
            diterima.
          </p>
          {confirmError ? (
            <FieldMessage invalid role="alert">
              {confirmError}
            </FieldMessage>
          ) : null}
          <Button
            type="button"
            className="min-h-11 w-fit"
            disabled={confirmPayment.isPending}
            onClick={() =>
              confirmPayment.mutate(assignment.id, {
                onSuccess: () =>
                  setNotice("Pembayaran dikonfirmasi. Tugas ini selesai."),
              })
            }
          >
            <Wallet className="h-4 w-4" aria-hidden="true" />
            {confirmPayment.isPending
              ? "Mengonfirmasi..."
              : "Saya sudah menerima pembayaran"}
          </Button>
        </section>
      ) : null}

      {assignment.payment?.proofObjectKey ? (
        <section className="flex flex-col gap-2" aria-labelledby="tugas-bukti">
          <h2 id="tugas-bukti" className="text-lg font-semibold text-foreground">
            Bukti pembayaran mitra
          </h2>
          <PaymentProofLink
            assignmentId={assignment.id}
            objectKey={assignment.payment.proofObjectKey}
          />
        </section>
      ) : null}

      <section className="flex flex-col gap-3" aria-labelledby="tugas-riwayat">
        <h2 id="tugas-riwayat" className="text-lg font-semibold text-foreground">
          Riwayat hasil
        </h2>
        <SubmissionHistory assignment={assignment} />
      </section>

      <AssignmentMessagesPanel
        assignmentId={assignment.id}
        assignmentStatus={assignment.status}
        userId={userId}
        headingLevel="h2"
      />

      {canDisputeAssignment(assignment) ? (
        <section
          className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:p-5"
          aria-labelledby="tugas-sengketa"
        >
          <h2 id="tugas-sengketa" className="text-lg font-semibold text-foreground">
            Ada masalah?
          </h2>
          <p className="text-sm text-muted-foreground">
            Kalau mitra tidak membayar atau hasil ditolak tanpa alasan jelas,
            ajukan sengketa supaya tim Karya meninjau.
          </p>
          <DisputeForm
            assignment={assignment}
            userId={userId}
            onOpened={(message) => setNotice(message)}
          />
        </section>
      ) : null}

      {assignment.events && assignment.events.length > 0 ? (
        <section className="flex flex-col gap-2" aria-labelledby="tugas-riwayat-status">
          <h2
            id="tugas-riwayat-status"
            className="text-lg font-semibold text-foreground"
          >
            Riwayat status
          </h2>
          <ol className="flex list-none flex-col gap-2">
            {assignment.events.map((event) => (
              <li
                key={event.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-card px-3 py-2 text-xs text-muted-foreground"
              >
                <span className="text-foreground">
                  {event.fromStatus
                    ? `${assignmentStatusLabel(event.fromStatus)} → ${assignmentStatusLabel(event.toStatus)}`
                    : assignmentStatusLabel(event.toStatus)}
                </span>
                <span>{formatDeadline(event.createdAt)}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {assignment.status === "PAID" ? (
        <EmptyState
          icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
          title="Tugas selesai"
          description="Pembayaran sudah kamu konfirmasi. Terima kasih sudah menyelesaikan pekerjaan ini."
        />
      ) : null}
    </div>
  );
}
