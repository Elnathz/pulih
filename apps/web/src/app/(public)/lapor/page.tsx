import type { Metadata } from "next";
import { ReportWorkspace } from "@/features/reporting/report-workspace";

export const metadata: Metadata = {
  title: "Lapor Judol · Pulih",
  description:
    "Laporkan situs, akun, atau rekening yang mempromosikan judi online tanpa perlu akun, lalu teruskan ke kanal resmi pemerintah.",
};

/**
 * Public Lapor Judol route (`D-035`, PRD F08, TDD 6.2). Deliberately outside
 * `PROTECTED_PREFIXES`: a guest must be able to report without an account.
 */
export default function LaporPage() {
  return <ReportWorkspace />;
}
