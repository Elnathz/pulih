import type { Metadata } from "next";
import { PartnerWorkspace } from "@/features/karya/partner/partner-workspace";

export const metadata: Metadata = {
  title: "Workspace Mitra Karya — Pulih",
  description:
    "Pembuatan draf pekerjaan, gerbang review admin dan pendanaan, serta status pekerjaan mitra.",
  robots: { index: false, follow: false },
};

/** Protected partner workspace route (`WBS 4.5.2`, PRD F04). */
export default function PartnerPage() {
  return <PartnerWorkspace />;
}
