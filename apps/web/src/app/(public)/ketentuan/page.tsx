import type { Metadata } from "next";
import { LegalDocumentView } from "@/features/legal/legal-document-page";
import { TERMS_DOCUMENT } from "@/features/legal/legal-documents";

export const metadata: Metadata = {
  title: "Ketentuan Layanan | Pulih",
  description:
    "Ketentuan Layanan Pulih versi 2026-11-30-v1 untuk cakupan demo kompetisi TECHCOMFEST 2027.",
};

export default function KetentuanPage() {
  return <LegalDocumentView document={TERMS_DOCUMENT} />;
}
