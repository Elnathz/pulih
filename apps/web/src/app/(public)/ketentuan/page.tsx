import type { Metadata } from "next";
import { LegalDocumentView } from "@/features/legal/legal-document-page";
import { TERMS_DOCUMENT } from "@/features/legal/legal-documents";

export const metadata: Metadata = {
  title: "Ketentuan Penggunaan | Pulih",
  description:
    "Baca cara menggunakan demo Pulih, bantuan yang tersedia, dan ketentuan akun.",
};

export default function KetentuanPage() {
  return <LegalDocumentView document={TERMS_DOCUMENT} />;
}
