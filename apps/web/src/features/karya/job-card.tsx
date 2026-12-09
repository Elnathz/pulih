"use client";

import Link from "next/link";
import { Clock, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  deliverableLabel,
  formatDeadline,
  formatDuration,
  formatIdr,
  formatSkillMatchLabel,
  type KaryaJob,
} from "./constants";

interface JobCardProps {
  job: KaryaJob;
}

/**
 * One Karya listing entry (PRD F04 FR-04.1). Reads only what the API exposes;
 * the sandbox and non-escrow labels are never hidden so a demo job cannot be
 * mistaken for a funded, real payment.
 */
export function JobCard({ job }: JobCardProps) {
  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:p-5">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <Link
            href={`/karya/${job.id}`}
            className="text-base font-semibold text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {job.title}
          </Link>
          <p className="text-sm text-muted-foreground">{job.partner.displayName}</p>
        </div>
        <p className="shrink-0 text-base font-semibold text-foreground">
          {formatIdr(job.rewardIdr)}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">{deliverableLabel(job.deliverableType)}</Badge>
        <Badge variant="secondary">{job.fundingLabel}</Badge>
        {job.demoOnly ? <Badge variant="outline">Sandbox demo</Badge> : null}
        {job.skills.map((skill) => (
          <Badge key={skill.skillCode} variant="outline">
            {skill.skillName}
          </Badge>
        ))}
        {job.skills.length > 0 && job.skillMatch ? (
          <Badge variant={job.skillMatch.eligible ? "secondary" : "outline"}>
            {formatSkillMatchLabel(job.skillMatch, "card")}
          </Badge>
        ) : null}
      </div>

      <p className="line-clamp-3 text-sm leading-relaxed text-foreground">
        {job.description}
      </p>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
          {job.remainingSlots} dari {job.quota} slot tersisa
        </span>
        <span className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {formatDuration(job.estimatedMinutes)}
        </span>
        <span>Tenggat {formatDeadline(job.deadlineAt)}</span>
      </div>

      <p className="rounded-md border border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
        {job.nonEscrowNotice}
      </p>
    </article>
  );
}
