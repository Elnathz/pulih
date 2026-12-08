import type { Metadata } from "next";
import { NyalaWorkspace } from "@/features/recovery/nyala-workspace";

export const metadata: Metadata = {
  title: "Nyala Check-in — Pulih",
  description:
    "Check-in harian pemulihan, dua streak laporan mandiri, kalender 93 hari, dan milestone kumulatif.",
};

/**
 * Protected Nyala route inside `(user)` workspace (`WBS 2.4`, `PRD F03`).
 */
export default function CheckInPage() {
  return <NyalaWorkspace />;
}
