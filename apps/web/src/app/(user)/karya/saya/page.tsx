import type { Metadata } from "next";
import { AssignmentWorkspace } from "@/features/karya/assignment-workspace";

export const metadata: Metadata = {
  title: "Tugas Saya di Karya — Pulih",
  robots: { index: false, follow: false },
};

export const instant = false;

/** Protected worker assignment list (`WBS 4.6`, TDD 6.2). */
export default async function KaryaSayaPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  return <AssignmentWorkspace initialTab={tab === "chat" ? "chat" : "tasks"} />;
}
