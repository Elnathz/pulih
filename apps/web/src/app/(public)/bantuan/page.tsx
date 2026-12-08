import type { Metadata } from "next";
import { HelpDirectory } from "@/features/public/help-directory";

export const metadata: Metadata = {
  title: "Bantuan Resmi · Pulih",
  description:
    "Direktori kanal dukungan resmi, pelaporan konten judi online, keamanan rekening, dan literasi keuangan tanpa perlu masuk akun.",
};

export default function BantuanPage() {
  return <HelpDirectory />;
}
