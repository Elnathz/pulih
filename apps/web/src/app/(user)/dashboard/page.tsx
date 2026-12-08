import type { Metadata } from "next";
import { DashboardWorkspace } from "@/features/dashboard/dashboard-workspace";

export const metadata: Metadata = {
  title: "Dashboard Pemulihan — Pulih",
  description:
    "Ringkasan dua streak Nyala, pola pemicu laporan mandiri, aktivitas Jeda, dan rekomendasi langkah harian.",
};

/**
 * Protected recovery dashboard route inside `(user)` workspace (`WBS 2.10`, `PRD F10`).
 */
export default function DashboardPage() {
  return <DashboardWorkspace />;
}
