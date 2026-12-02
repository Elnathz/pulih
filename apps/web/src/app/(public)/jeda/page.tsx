import type { Metadata } from "next";
import { JedaWorkspace } from "@/features/intervention/jeda-workspace";

export const metadata: Metadata = {
  title: "Jeda Sejenak — Pulih",
  description:
    "Panduan bantu diri non-klinis dan akses rujukan resmi tanpa login, tetap tersedia meski koneksi API terganggu.",
};

/**
 * Public Jeda route (WBS 2.6, PRD F11, TDD T11, D-026).
 */
export default function JedaPage() {
  return <JedaWorkspace />;
}
