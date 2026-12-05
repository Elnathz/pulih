import type { Metadata } from "next";
import { AssignmentDetail } from "@/features/karya/assignment-detail";

export const metadata: Metadata = {
  title: "Detail Tugas Karya — Pulih",
  robots: { index: false, follow: false },
};

interface AssignmentDetailPageProps {
  params: Promise<{ id: string }>;
}

// The assignment id comes from the URL and the shell reads `usePathname()`, so
// this segment keeps blocking on the server (Next 16 "blocking-prerender-dynamic").
export const instant = false;

/** Protected worker assignment detail (`WBS 4.6`, TDD 6.2). */
export default async function AssignmentDetailPage({
  params,
}: AssignmentDetailPageProps) {
  const { id } = await params;
  return <AssignmentDetail assignmentId={id} />;
}
