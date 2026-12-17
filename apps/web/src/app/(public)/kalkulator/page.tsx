import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CalculatorPanel } from "@/features/education/calculator-panel";

export const metadata: Metadata = {
  title: "Kalkulator Pengeluaran · Pulih",
  description: "Perkirakan pengeluaran judi per bulan dan per tahun langsung di perangkatmu.",
};

export default function KalkulatorPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5">
      <Button asChild variant="link" className="min-h-11 self-start px-0 text-primary underline">
        <Link href="/edukasi">
          <ArrowLeft aria-hidden="true" />
          Kembali ke artikel
        </Link>
      </Button>
      <CalculatorPanel />
    </div>
  );
}
