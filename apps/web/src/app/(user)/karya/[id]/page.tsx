import type { Metadata } from "next";
import { JobDetail } from "@/features/karya/job-detail";

export const metadata: Metadata = {
  title: "Detail Pekerjaan — Pulih",
  robots: { index: false, follow: false },
};

interface JobDetailPageProps {
  params: Promise<{ id: string }>;
}

// The job id comes from the URL and the shell reads `usePathname()`, so this
// segment keeps blocking on the server (Next 16 "blocking-prerender-dynamic").
export const instant = false;

/** Protected Karya job detail and claim (`WBS 4.5.1`, TDD 6.2). */
export default async function JobDetailPage({ params }: JobDetailPageProps) {
  const { id } = await params;
  return <JobDetail jobId={id} />;
}
