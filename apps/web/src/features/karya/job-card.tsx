"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock, Users } from "lucide-react";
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

const DELIVERABLE_COVERS: Record<string, string> = {
  TEXT: "/illustrations/karya-cover-text.jpg",
  LINK: "/illustrations/karya-cover-link.jpg",
  FILE: "/illustrations/karya-cover-file.jpg",
};

/**
 * One Karya listing entry (PRD F04 FR-04.1). Reads only what the API exposes;
 * the sandbox and non-escrow labels are never hidden so a demo job cannot be
 * mistaken for a funded, real payment.
 */
export function JobCard({ job }: JobCardProps) {
  const coverSrc =
    DELIVERABLE_COVERS[job.deliverableType] ?? "/illustrations/karya-cover-text.jpg";

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card transition-[border-color] duration-200 hover:border-primary/40">
      <Link
        href={`/karya/${job.id}`}
        tabIndex={-1}
        aria-hidden="true"
        className="relative aspect-[16/9] w-full overflow-hidden border-b border-border bg-secondary"
      >
        <Image
          src={coverSrc}
          alt=""
          fill
          sizes="(min-width: 768px) 45vw, 100vw"
          className="object-cover transition-transform duration-500 ease-[var(--ease-pulih)] group-hover:scale-[1.03]"
        />
        <span className="absolute left-3 top-3 rounded-sm bg-background/92 px-2.5 py-1 text-xs font-semibold text-foreground backdrop-blur-xs">
          {deliverableLabel(job.deliverableType)}
        </span>
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
        <div className="flex flex-col gap-3">
          <div className="flex min-w-0 items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-xs font-medium text-muted-foreground">
                {job.partner.displayName}
              </span>
              <Link
                href={`/karya/${job.id}`}
                className="text-base font-semibold leading-snug text-foreground underline-offset-4 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {job.title}
              </Link>
            </div>
            <p className="font-display tabular-nums-idr shrink-0 text-lg font-semibold text-primary">
              {formatIdr(job.rewardIdr)}
            </p>
          </div>

          <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {job.description}
          </p>

          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary">{job.fundingLabel}</Badge>
            {job.demoOnly ? (
              <Badge variant="outline">Sandbox demo</Badge>
            ) : null}
            {job.skills.map((skill) => (
              <span
                key={skill.skillCode}
                className="rounded-sm border border-border px-2 py-0.5 text-xs text-muted-foreground"
              >
                {skill.skillName}
              </span>
            ))}
            {job.skills.length > 0 && job.skillMatch ? (
              <Badge variant={job.skillMatch.eligible ? "secondary" : "outline"}>
                {formatSkillMatchLabel(job.skillMatch, "card")}
              </Badge>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                {job.remainingSlots} dari {job.quota} slot tersisa
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {formatDuration(job.estimatedMinutes)}
              </span>
              <span>Tenggat {formatDeadline(job.deadlineAt)}</span>
            </div>

            <Link
              href={`/karya/${job.id}`}
              className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span>Lihat detail</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          <p className="border-t border-border pt-2.5 text-xs leading-relaxed text-muted-foreground">
            {job.nonEscrowNotice}
          </p>
        </div>
      </div>
    </article>
  );
}
