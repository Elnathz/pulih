import type { Metadata } from "next";
import { KaryaWorkspace } from "@/features/karya/karya-workspace";

export const metadata: Metadata = {
  title: "Karya — Pulih",
  description:
    "Pekerjaan dari mitra terverifikasi dengan tarif tetap, kriteria jelas, dan kuota yang dijaga server.",
  robots: { index: false, follow: false },
};

/** Protected Karya listing route (`WBS 4.5.1`, PRD F04). */
export default function KaryaPage() {
  return <KaryaWorkspace />;
}
