"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useSession } from "@/features/auth/use-session";
import { JobCover } from "./job-cover";
import {
  deliverableLabel,
  formatDeadline,
  formatDuration,
  formatIdr,
  formatSkillMatchLabel,
  partnerOrganizationName,
  type KaryaJob,
} from "./constants";

interface JobCardProps {
  job: KaryaJob;
}

/**
 * One Karya listing entry (PRD F04 FR-04.1).
 */
export function JobCard({ job }: JobCardProps) {
  const { userId } = useSession();
  return (
    <article className="group relative flex h-full min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-3 hover:border-primary/50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring sm:p-4">
      <div className="flex items-start gap-3 sm:gap-4">
        <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-secondary sm:w-28">
          <JobCover job={job} userId={userId} sizes="(min-width: 640px) 112px, 80px" />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="pr-5 text-xs font-medium text-muted-foreground [overflow-wrap:anywhere]">
            {partnerOrganizationName(job.partner)}
          </p>
          <h2 className="pr-5 text-base font-semibold leading-snug text-foreground [overflow-wrap:anywhere]">
            <Link
              href={`/karya/${job.id}`}
              className="underline-offset-4 after:absolute after:inset-0 after:rounded-xl group-hover:underline focus-visible:underline focus-visible:outline-none"
            >
              {job.title}
              <ChevronRight className="absolute right-3 top-3 size-4 text-muted-foreground sm:right-4 sm:top-4" aria-hidden="true" />
            </Link>
          </h2>
          {job.demoOnly ? (
            <p className="text-xs font-semibold text-muted-foreground">Tanpa bayaran</p>
          ) : (
            <p className="tabular-nums-idr text-lg font-semibold leading-tight text-primary">
              {formatIdr(job.rewardIdr)}
            </p>
          )}
          <p className="line-clamp-1 text-sm leading-snug text-muted-foreground [overflow-wrap:anywhere]">
            {job.description}
          </p>
        </div>
      </div>

      <div className="space-y-1.5 border-t border-border pt-2.5 text-xs leading-snug text-muted-foreground">
        <ul className="tabular-nums-idr flex list-none flex-wrap gap-x-3 gap-y-1">
          <li>{job.remainingSlots} dari {job.quota} slot tersisa</li>
          <li>{formatDuration(job.estimatedMinutes)}</li>
          <li>Tenggat {formatDeadline(job.deadlineAt)}</li>
        </ul>
        <p className="[overflow-wrap:anywhere]">
          {deliverableLabel(job.deliverableType)}
          {job.skills.length ? ` · ${job.skills.map((skill) => skill.skillName).join(", ")}` : ""}
        </p>
        {job.skills.length > 0 && job.skillMatch ? (
          <p>{formatSkillMatchLabel(job.skillMatch, "card")}</p>
        ) : null}
      </div>
    </article>
  );
}
