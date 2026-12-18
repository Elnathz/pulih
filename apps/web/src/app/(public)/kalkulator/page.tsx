import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { CalculatorPanel } from "@/features/education/calculator-panel";

export const metadata: Metadata = {
  title: "Kalkulator Pengeluaran · Pulih",
  description: "Perkirakan pengeluaran judi per bulan dan per tahun langsung di perangkatmu.",
};

export default function KalkulatorPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <Link
        href="/edukasi"
        className="inline-flex min-h-11 w-fit items-center gap-1 text-sm font-medium text-primary underline-offset-4 transition-colors hover:text-primary/80 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        <span>Kembali ke artikel</span>
      </Link>
      <CalculatorPanel />
    </div>
  );
}
