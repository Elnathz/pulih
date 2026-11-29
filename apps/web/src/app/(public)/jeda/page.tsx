import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { STATIC_JEDA_STEPS } from "@/lib/mocks/shell-mocks";

/**
 * Public Jeda route with static API-independent fallback steps (TDD 7, AGENTS 8.2).
 */
export default function JedaPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Badge variant="secondary" className="w-fit">
          Tersedia tanpa login · Fallback statis aktif
        </Badge>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Jeda Sejenak
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Panduan langkah cepat saat dorongan muncul. Halaman ini tetap dapat
          diakses meskipun koneksi API tidak tersedia. Alur pemicu dan refleksi
          penuh disiapkan di WBS 2.6.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {STATIC_JEDA_STEPS.map((step) => (
          <Card key={step.id}>
            <CardHeader>
              <Badge variant="outline" className="w-fit">
                {step.durationHint}
              </Badge>
              <CardTitle className="pt-1 text-base">{step.title}</CardTitle>
              <CardDescription>{step.instruction}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Butuh dukungan lanjutan?</CardTitle>
          <CardDescription>
            Pulih bukan layanan darurat medis atau terapi. Kamu dapat membuka
            daftar rujukan resmi yang tersedia.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link href="/bantuan">Lihat Rujukan Resmi</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/">Kembali ke Beranda</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
