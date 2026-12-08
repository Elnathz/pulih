import type { Metadata } from "next";
import { AssignmentWorkspace } from "@/features/karya/assignment-workspace";

export const metadata: Metadata = {
  title: "Tugas Saya di Karya — Pulih",
  robots: { index: false, follow: false },
};

/** Protected worker assignment list (`WBS 4.6`, TDD 6.2). */
export default function KaryaSayaPage() {
  return <AssignmentWorkspace />;
}
