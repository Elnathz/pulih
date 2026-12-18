import type { Metadata } from "next";
import { AssignmentDiscussion } from "@/features/karya/assignment-discussion";

export const metadata: Metadata = {
  title: "Diskusi Tugas Karya | Pulih",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function WorkerDiscussionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AssignmentDiscussion assignmentId={id} viewer="worker" />;
}
