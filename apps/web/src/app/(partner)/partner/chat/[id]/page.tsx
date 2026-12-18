import type { Metadata } from "next";
import { AssignmentDiscussion } from "@/features/karya/assignment-discussion";

export const metadata: Metadata = { title: "Diskusi Tugas Mitra | Pulih" };

export const instant = false;

export default async function PartnerDiscussionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AssignmentDiscussion assignmentId={id} viewer="partner" />;
}
