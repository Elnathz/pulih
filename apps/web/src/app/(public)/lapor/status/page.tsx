import type { Metadata } from "next";
import { ReportStatusLookup } from "@/features/reporting/report-status-lookup";

export const metadata: Metadata = {
  title: "Cek Status Laporan · Pulih",
  description:
    "Buka status laporan judol tanpa akun memakai nomor laporan dan kode lacak yang kamu simpan.",
  robots: { index: false, follow: false },
};

/**
 * Public guest status route (`D-035`). Outside `PROTECTED_PREFIXES` on purpose:
 * the token, not an account, authorises the read.
 */
export default function LaporStatusPage() {
  return <ReportStatusLookup />;
}
