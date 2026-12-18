import type { Metadata } from "next";
import { MyReportsList } from "@/features/reporting/my-reports-list";

export const metadata: Metadata = {
  title: "Laporan Saya · Pulih",
  robots: { index: false, follow: false },
};

/**
 * Owner report list (`GET /reports/mine`, `@Roles('USER')`). Protected route:
 * an account, not a token, scopes this query.
 */
export default function LaporanSayaPage() {
  return <MyReportsList />;
}
