import type { Metadata } from "next";

import { KonsultasiWorkspace } from "@/features/consultation/konsultasi-workspace";

export const metadata: Metadata = {
  title: "Konsultasi & Rujukan | Pulih",
  description:
    "Direktori rujukan resmi gratis dan penjadwalan konsultasi dalam Mode Sandbox.",
  robots: { index: false, follow: false },
};

export default function KonsultasiPage() {
  return <KonsultasiWorkspace />;
}
