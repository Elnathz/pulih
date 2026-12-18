import type { Metadata } from "next";
import { NotFoundView } from "@/components/shared/status-page";
import { PublicFooter } from "@/components/shell/public-footer";
import { PublicHeader } from "@/components/shell/public-header";

export const metadata: Metadata = {
  title: "Halaman Tidak Tersedia | Pulih",
  robots: { index: false, follow: false },
};

export default function RootNotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main
        id="konten"
        tabIndex={-1}
        className="flex flex-1 items-center focus:outline-none"
      >
        <NotFoundView context="public" />
      </main>
      <PublicFooter />
    </div>
  );
}
