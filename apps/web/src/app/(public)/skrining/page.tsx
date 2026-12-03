import type { Metadata } from "next";
import { ScreeningWorkspace } from "@/features/screening/screening-workspace";

export const metadata: Metadata = {
  title: "Kenali Diri — Pulih",
  description:
    "Refleksi dan skrining anonim non-klinis di memori browser tanpa skor diagnosis dan tanpa mengirim jawaban ke server.",
};

/**
 * Public Kenali Diri route (WBS 2.8, PRD F09, TDD 5.1/T09, PR #18 Tahap A).
 */
export default function SkriningPage() {
  return <ScreeningWorkspace />;
}
