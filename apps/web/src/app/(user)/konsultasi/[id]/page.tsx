import type { Metadata } from "next";
import { KonsultasiDetailWorkspace } from "@/features/consultation/konsultasi-detail-workspace";

export const metadata: Metadata = {
  title: "Profil & Jadwal Pendamping | Pulih",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function KonsultasiDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <KonsultasiDetailWorkspace professionalId={id} />;
}
