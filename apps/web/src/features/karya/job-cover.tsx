"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { jobCoverPath, useKaryaImageQuery } from "./karya-image";

export const KARYA_DELIVERABLE_COVERS: Record<string, string> = {
  TEXT: "/illustrations/karya-cover-text.jpg",
  TEXT_AND_FILE: "/illustrations/karya-cover-link.jpg",
  FILE: "/illustrations/karya-cover-file.jpg",
};

const FIXTURE_COVERS: Record<string, string> = {
  "f1390001-0000-4000-8000-000000000002": "/illustrations/karya-seed-copydesk-photo.webp",
  "f1390001-0000-4000-8000-000000000003": "/illustrations/karya-seed-dashboard-photo.webp",
  "f1390001-0000-4000-8000-000000000004": "/illustrations/karya-seed-library-photo.webp",
  "f1390001-0000-4000-8000-000000000005": "/illustrations/karya-seed-energy-photo.webp",
  "f1390001-0000-4000-8000-000000000006": "/illustrations/karya-seed-schedule-photo.webp",
};

export function fallbackJobCover({ id, deliverableType }: { id: string; deliverableType: string }) {
  return FIXTURE_COVERS[id] ?? KARYA_DELIVERABLE_COVERS[deliverableType] ?? KARYA_DELIVERABLE_COVERS.TEXT;
}

export function JobCover({
  job,
  userId,
  sizes,
  className,
}: {
  job: { id: string; deliverableType: string; hasCover?: boolean; revision?: number };
  userId: string | null;
  sizes: string;
  className?: string;
}) {
  const query = useKaryaImageQuery(jobCoverPath(job.id), userId, Boolean(job.hasCover), job.revision);
  const [failedCover, setFailedCover] = useState<string>();
  const retriedJob = useRef<string | undefined>(undefined);
  const uploaded = query.data !== failedCover ? query.data : undefined;
  const src = uploaded ?? fallbackJobCover(job);

  return (
    <Image
      src={src}
      alt=""
      fill
      sizes={sizes}
      unoptimized={Boolean(uploaded)}
      referrerPolicy="no-referrer"
      className={cn("object-cover", className)}
      onError={uploaded ? () => {
        setFailedCover(uploaded);
        if (retriedJob.current !== job.id) {
          retriedJob.current = job.id;
          void query.refetch();
        }
      } : undefined}
    />
  );
}
