import type { Metadata } from "next";
import { LegalDocumentView } from "@/features/legal/legal-document-page";
import { PRIVACY_DOCUMENT } from "@/features/legal/legal-documents";

export const metadata: Metadata = {
  title: "Privasi dan Keamanan | Pulih",
  description: "Ketahui data yang disimpan Pulih, siapa yang bisa melihatnya, dan cara meminta penghapusan.",
};

export default function PrivasiPage() {
  return <LegalDocumentView document={PRIVACY_DOCUMENT} />;
}
