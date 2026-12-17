"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, CheckCircle2, Clock, Users } from "lucide-react";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { JobCover } from "./job-cover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSession } from "@/features/auth/use-session";
import {
  claimBlockedReason,
  deliverableLabel,
  partnerOrganizationName,
  formatDeadline,
  formatDuration,
  formatIdr,
  formatSkillMatchLabel,
  type KaryaAssignment,
} from "./constants";
import {
  karyaErrorMessage,
  useClaimJob,
  useKaryaJob,
} from "./karya-api";

interface JobDetailProps {
  jobId: string;
}

/**
 * Karya job detail and claim (`WBS 4.5.1`, PRD F04 FR-04.2/FR-04.3). The API
 * decides `isClaimable`; the button only mirrors it. A `409 SLOT_UNAVAILABLE`
 * means quota ran out between render and click, so the detail is refetched.
 */
export function JobDetail({ jobId }: JobDetailProps) {
  const session = useSession();
  const userId = session.userId;
  const enabled = session.status === "masuk" && Boolean(userId);

  const jobQuery = useKaryaJob(userId, jobId, enabled);
  const claimJob = useClaimJob(userId);
  const [claimed, setClaimed] = React.useState<KaryaAssignment | null>(null);

  const job = jobQuery.data;

  if (session.loading || jobQuery.isLoading) {
    return <LoadingState label="Memuat pekerjaan..." rows={4} />;
  }

  if (!enabled) {
    return (
      <ErrorState
        title="Sesi akun belum aktif"
        description="Masuk ke akunmu terlebih dahulu untuk membuka pekerjaan ini."
      />
    );
  }

  if (jobQuery.isError || !job) {
    const notFound =
      jobQuery.error &&
      typeof jobQuery.error === "object" &&
      "status" in jobQuery.error &&
      jobQuery.error.status === 404;
    return (
      <div className="flex flex-col gap-4">
        <ErrorState
          title={notFound ? "Pekerjaan tidak ditemukan" : "Pekerjaan gagal dimuat"}
          description={
            notFound
              ? "Pekerjaan mungkin sudah ditutup, kuotanya penuh, atau pendanaannya belum jelas."
              : karyaErrorMessage(jobQuery.error)
          }
          onRetry={notFound ? undefined : () => void jobQuery.refetch()}
        />
        <Button asChild variant="outline" className="min-h-11 w-fit">
          <Link href="/karya">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke daftar Karya
          </Link>
        </Button>
      </div>
    );
  }

  const blockedReason = claimBlockedReason(job);
  const claimError = claimJob.isError ? karyaErrorMessage(claimJob.error) : null;
  const slotGone =
    claimJob.error &&
    typeof claimJob.error === "object" &&
    "code" in claimJob.error &&
    claimJob.error.code === "SLOT_UNAVAILABLE";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Button asChild variant="ghost" className="min-h-11 -ml-2">
          <Link href="/karya">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke daftar Karya
          </Link>
        </Button>
      </div>

      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{deliverableLabel(job.deliverableType)}</Badge>
          <Badge variant="secondary">{job.demoOnly ? "Nominal tidak dibayarkan" : job.fundingLabel}</Badge>
        </div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {job.title}
        </h1>
        <p className="text-sm text-muted-foreground">
          Mitra{" "}
          <span className="font-medium text-foreground">
            {partnerOrganizationName(job.partner)}
          </span>
        </p>
      </header>

      <div className="relative aspect-[3/1] min-h-28 max-h-56 overflow-hidden rounded-xl border border-border bg-secondary">
        <JobCover job={job} userId={userId} sizes="(min-width: 768px) 720px, 100vw" />
      </div>

      <dl className="grid grid-cols-2 gap-4 rounded-lg border border-border bg-card p-4 sm:grid-cols-4">
        <div className="flex flex-col gap-1">
          <dt className="text-xs text-muted-foreground">Tarif</dt>
          <dd className="text-base font-semibold text-foreground">
            {formatIdr(job.rewardIdr)}
          </dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="flex items-center gap-1 text-xs text-muted-foreground">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            Slot
          </dt>
          <dd className="text-sm text-foreground">
            {job.remainingSlots} dari {job.quota} tersisa
          </dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Perkiraan waktu
          </dt>
          <dd className="text-sm text-foreground">
            {formatDuration(job.estimatedMinutes)}
          </dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-xs text-muted-foreground">Batas revisi</dt>
          <dd className="text-sm text-foreground">{job.revisionLimit} kali</dd>
        </div>
      </dl>

      <p className="text-sm text-foreground">
        Tenggat <span className="font-medium">{formatDeadline(job.deadlineAt)}</span>
      </p>

      <section className="flex flex-col gap-2" aria-labelledby="karya-deskripsi">
        <h2 id="karya-deskripsi" className="text-lg font-semibold text-foreground">
          Deskripsi
        </h2>
        <p className="whitespace-pre-line break-words text-sm leading-relaxed text-foreground">
          {job.description}
        </p>
      </section>

      <section className="flex flex-col gap-2" aria-labelledby="karya-instruksi">
        <h2 id="karya-instruksi" className="text-lg font-semibold text-foreground">
          Instruksi
        </h2>
        <p className="whitespace-pre-line break-words text-sm leading-relaxed text-foreground">
          {job.instructions}
        </p>
      </section>

      <section className="flex flex-col gap-2" aria-labelledby="karya-kriteria">
        <h2 id="karya-kriteria" className="text-lg font-semibold text-foreground">
          Kriteria diterima
        </h2>
        <p className="whitespace-pre-line break-words text-sm leading-relaxed text-foreground">
          {job.acceptanceCriteria}
        </p>
      </section>

      {job.skills.length > 0 ? (
        <section className="flex flex-col gap-2" aria-labelledby="karya-skill">
          <h2 id="karya-skill" className="text-lg font-semibold text-foreground">
            Keterampilan
          </h2>
          <div className="flex flex-wrap gap-2">
            {job.skills.map((skill) => (
              <Badge key={skill.skillCode} variant="outline">
                {skill.skillName} (level {skill.minLevel})
              </Badge>
            ))}
            {job.skillMatch ? (
              <Badge
                variant={job.skillMatch.eligible ? "secondary" : "outline"}
              >
                {formatSkillMatchLabel(job.skillMatch, "detail")}
              </Badge>
            ) : null}
          </div>
        </section>
      ) : null}

      <div className="flex items-start gap-3 rounded-lg border border-border bg-muted p-4">
        <AlertTriangle
          className="mt-0.5 h-5 w-5 shrink-0 text-foreground"
          aria-hidden="true"
        />
        <p className="text-sm text-muted-foreground">{job.demoOnly ? "Nominal ini tidak dibayarkan. Tidak ada dana yang dititipkan di Pulih." : job.nonEscrowNotice}</p>
      </div>

      <section className="flex flex-col gap-2" aria-labelledby="karya-komitmen">
        <h2 id="karya-komitmen" className="text-lg font-semibold text-foreground">
          Komitmen pembayaran
        </h2>
        <p className="whitespace-pre-line break-words text-sm leading-relaxed text-foreground">
          {job.paymentCommitment}
        </p>
      </section>

      <section
        className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:p-5"
        aria-labelledby="karya-ambil"
      >
        <h2 id="karya-ambil" className="text-lg font-semibold text-foreground">
          Ambil pekerjaan
        </h2>

        {claimed ? (
          <div
            className="flex flex-col gap-2 rounded-md border border-border bg-secondary p-4 text-secondary-foreground"
            role="status"
          >
            <p className="flex items-center gap-2 text-sm font-medium">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Pekerjaan berhasil diambil.
            </p>
            <p className="text-sm">
              Tarif dan tenggat sudah dikunci pada salinan pekerjaanmu. Buka ruang
              kerja untuk mulai mengerjakan.
            </p>
            <Button asChild className="min-h-11 w-fit">
              <Link href="/karya/saya">Buka ruang kerja Karya</Link>
            </Button>
          </div>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Dengan mengambil pekerjaan ini, tarif dan tenggat dikunci apa adanya.
              Upah dibayar langsung oleh mitra di luar Pulih, lalu kamu
              mengonfirmasi penerimaannya.
            </p>

            {claimError ? (
              <p
                className="rounded-md border border-destructive bg-card px-3 py-2 text-sm text-foreground"
                role="alert"
              >
                {claimError}
              </p>
            ) : null}

            {slotGone ? (
              <Button
                type="button"
                variant="outline"
                className="min-h-11 w-fit"
                onClick={() => void jobQuery.refetch()}
              >
                Muat ulang pekerjaan
              </Button>
            ) : null}

            <Button
              type="button"
              className="min-h-11 w-fit"
              disabled={Boolean(blockedReason) || claimJob.isPending}
              onClick={() =>
                claimJob.mutate(
                  { jobId: job.id },
                  { onSuccess: (assignment) => setClaimed(assignment) },
                )
              }
            >
              {claimJob.isPending
                ? "Mengambil pekerjaan..."
                : blockedReason
                  ? "Belum bisa diambil"
                  : "Ambil pekerjaan ini"}
            </Button>

            {blockedReason ? (
              <p className="text-sm text-muted-foreground">{blockedReason}</p>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
