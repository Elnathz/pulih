"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { ErrorState } from "@/components/shared/error-state";
import { ApiClientError } from "@/lib/api/client";
import { formatDateId } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useKaryaAssignments } from "../assignment-api";
import { jobStatusLabel } from "../constants";
import { JobCover } from "../job-cover";
import { partnerErrorMessage, usePartnerJobs, usePartnerSummary } from "./partner-api";
import "./partner-overview.css";

const formatCount = new Intl.NumberFormat("id-ID");
const incomingReviewPriorityThreshold = 4;

export function PartnerOverview({ userId }: { userId: string | null }) {
  const summary = usePartnerSummary(userId);
  const olderApi = summary.error instanceof ApiClientError && summary.error.status === 404;
  const jobs = usePartnerJobs(userId);
  const assignments = useKaryaAssignments(userId, { roleView: "PARTNER" }, olderApi);
  const latestJobs = jobs.data?.pages[0]?.items.slice(0, 3);
  const loadedJobs = olderApi ? jobs.data?.pages.flatMap((page) => page.items) : undefined;
  const loadedAssignments = olderApi ? assignments.data?.pages.flatMap((page) => page.items) : undefined;
  const incomingCount = summary.data?.incomingAssignments ?? loadedAssignments?.filter(({ status }) =>
    status === "SUBMITTED" || status === "UNDER_REVIEW").length;
  const prioritizeIncoming = (incomingCount ?? 0) >= incomingReviewPriorityThreshold;

  const cards = [
    {
      label: "Pekerjaan dibuat",
      href: "/partner/pekerjaan",
      tone: "text-foreground",
      count: summary.data?.totalJobs ?? loadedJobs?.length,
      more: olderApi && jobs.hasNextPage,
    },
    {
      label: "Terbuka",
      href: "/partner/pekerjaan",
      tone: "text-emerald-800",
      count: summary.data?.openJobs ?? loadedJobs?.filter(({ status }) => status === "OPEN").length,
      more: olderApi && jobs.hasNextPage,
    },
    {
      label: "Sedang berlangsung",
      href: "/partner/hasil-masuk",
      tone: "text-sky-800",
      count: summary.data?.inProgressAssignments ?? loadedAssignments?.filter(({ status }) =>
        status === "ASSIGNED" || status === "IN_PROGRESS" || status === "REVISION_REQUESTED").length,
      more: olderApi && assignments.hasNextPage,
    },
    {
      label: "Hasil masuk",
      href: "/partner/hasil-masuk",
      tone: prioritizeIncoming ? "text-destructive" : "text-amber-800",
      count: incomingCount,
      hint: incomingCount ? (prioritizeIncoming ? "Prioritas tinjauan" : "Perlu ditinjau") : undefined,
      more: olderApi && assignments.hasNextPage,
    },
  ];

  const error = olderApi ? assignments.error : summary.error;
  const loading = summary.isLoading || (olderApi && (jobs.isLoading || assignments.isLoading));

  return (
    <div className="space-y-7 sm:space-y-9">
      <section aria-label="Ringkasan Karya" aria-busy={loading} className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {cards.map(({ label, href, count, more, tone, hint }) => {
            const color = count && count > 0 ? tone : "text-muted-foreground";

            return (
              <Link
                key={label}
                href={href}
                className={cn(
                  "partner-metric-card flex min-h-32 flex-col justify-between gap-3 rounded-xl border px-4 py-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:px-5",
                  color,
                )}
              >
                <span className="flex items-start justify-between gap-1.5 text-sm leading-snug font-medium text-muted-foreground">
                  {label}
                  <ArrowUpRight className="size-4 shrink-0 text-primary" aria-hidden="true" />
                </span>
                <span className="space-y-1">
                  <span className={cn("block text-3xl leading-none font-semibold tracking-tight wrap-anywhere tabular-nums", color)}>
                    {count === undefined || (more && count === 0) ? "–" : formatCount.format(count) + (more ? "+" : "")}
                  </span>
                  <span className="block min-h-4 text-xs leading-tight font-semibold">{hint}</span>
                </span>
              </Link>
            );
          })}
        </div>
        {Boolean(error) && (
          <ErrorState title="Ringkasan gagal dimuat" description={partnerErrorMessage(error)} onRetry={() => {
            if (olderApi) void assignments.refetch();
            else void summary.refetch();
          }} />
        )}
      </section>

      <section aria-labelledby="partner-latest-jobs" aria-busy={jobs.isLoading} className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <h2 id="partner-latest-jobs" className="text-lg font-semibold tracking-tight">Pekerjaan terbaru</h2>
          <Link href="/partner/pekerjaan" className="group inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            Lihat semua pekerjaan
            <ArrowRight aria-hidden="true" className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
          </Link>
        </div>
        {jobs.isError ? (
          <ErrorState title="Pekerjaan terbaru gagal dimuat" description={partnerErrorMessage(jobs.error)} onRetry={() => void jobs.refetch()} />
        ) : latestJobs?.length ? (
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-[var(--control-shadow)]">
            {latestJobs.map((job) => (
              <li key={job.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 px-3 py-3.5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-4 sm:px-4">
                <div className="relative row-span-2 h-11 w-14 overflow-hidden rounded-md bg-muted sm:row-span-1 sm:h-12 sm:w-16">
                  <JobCover job={job} userId={userId} sizes="(min-width: 640px) 64px, 56px" />
                </div>
                <div className="min-w-0">
                  <p className="break-words text-sm leading-snug font-semibold sm:text-base">{job.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground sm:text-sm">Dibuat <time dateTime={job.createdAt}>{formatDateId(job.createdAt)}</time></p>
                </div>
                <span className={cn(
                  "col-start-2 mt-2 w-fit rounded-md px-2 py-1 text-xs font-medium sm:col-start-3 sm:mt-0",
                  job.status === "OPEN" ? "bg-emerald-50 text-emerald-800" :
                    job.status === "REVIEW" ? "bg-amber-50 text-amber-800" : "bg-muted text-muted-foreground",
                )}>
                  {jobStatusLabel(job.status)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl border border-border bg-card px-4 py-5 text-sm text-muted-foreground">
            {jobs.isLoading ? "Memuat pekerjaan terbaru…" : "Belum ada pekerjaan yang dibuat."}
          </p>
        )}
      </section>
    </div>
  );
}
