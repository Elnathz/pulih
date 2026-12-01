import type { Metadata } from "next";
import { LegalDocumentView } from "@/features/legal/legal-document-page";
import { PRIVACY_DOCUMENT } from "@/features/legal/legal-documents";

export const metadata: Metadata = {
  title: "Kebijakan Privasi | Pulih",
  description:
    "Kebijakan Privasi Pulih versi 2026-11-30-v1 mengenai pelindungan data sensitif, persetujuan, dan keamanan.",
};

export default function PrivasiPage() {
  return <LegalDocumentView document={PRIVACY_DOCUMENT} />;
}
