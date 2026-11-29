import Link from "next/link";
import { HelpCta } from "@/components/shared/help-cta";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function HomePage() {
  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-5 rounded-xl border border-border bg-card p-6 sm:p-10">
        <Badge variant="secondary" className="w-fit">
          Kerangka awal WBS 1.6 (desain final menyusul di WBS 2.2)
        </Badge>
        <div className="flex max-w-2xl flex-col gap-3">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Mulai kembali, satu langkah setiap hari.
          </h1>
          <p className="text-base text-muted-foreground">
            Masa depan bukan taruhan. Pulih membantu langkah pemulihan dari judi
            online lewat edukasi, intervensi cepat Jeda, rutinitas harian, dan
            peluang kerja sah melalui Karya.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <HelpCta label="Butuh Jeda sekarang" />
          <Button asChild variant="outline">
            <Link href="/skrining">Kenali Diri (Anonim)</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/edukasi">Kenali Judol</Link>
          </Button>
        </div>
      </section>

      <section aria-label="Ringkasan pilar" className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Kesadaran dan Jeda</CardTitle>
            <CardDescription>
              Akses materi edukasi, skrining anonim di perangkat sendiri, dan
              panduan Jeda tanpa perlu masuk akun.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/jeda"
              className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4"
            >
              Buka panduan Jeda
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Rutinitas Pemulihan</CardTitle>
            <CardDescription>
              Check-in harian Nyala, pemetaan pemicu, dan ringkasan progres
              berdasarkan laporan pribadi.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4"
            >
              Lihat kerangka dashboard
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ekonomi dan Karya</CardTitle>
            <CardDescription>
              Buku catatan keuangan manual dan akses tugas produktif dari mitra
              terverifikasi tanpa biaya pendaftaran.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/karya"
              className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4"
            >
              Lihat kerangka Karya
            </Link>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
