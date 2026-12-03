import Link from "next/link";
import { ArrowUpRight, ShieldCheck, Stethoscope } from "lucide-react";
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
import { OFFICIAL_HELP_CHANNELS } from "./official-help";

export function HelpDirectory() {
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">Terbuka tanpa login</Badge>
          <Badge variant="outline">Non-klinis · Rujukan resmi</Badge>
        </div>
        <div className="flex max-w-3xl flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Bantuan dan Rujukan Resmi
          </h1>
          <p className="text-base text-muted-foreground">
            Kumpulan kanal resmi pemerintah Indonesia dan otoritas terkait untuk
            dukungan kesehatan jiwa, pelaporan konten judi online, keamanan
            rekening, dan literasi keuangan. Pulih tidak menyediakan terapi klinis
            atau diagnosis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <HelpCta label="Butuh Jeda sekarang" />
          <Button asChild variant="outline" className="min-h-11">
            <Link href="/skrining">Kenali Diri (Anonim)</Link>
          </Button>
          <Button asChild variant="ghost" className="min-h-11">
            <Link href="/edukasi">Lihat edukasi</Link>
          </Button>
        </div>
      </section>

      <section
        aria-label="Daftar kanal bantuan resmi"
        className="grid gap-4 md:grid-cols-2"
      >
        {OFFICIAL_HELP_CHANNELS.map((channel) => (
          <Card key={channel.id} className="flex flex-col justify-between">
            <CardHeader className="gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="secondary">{channel.category}</Badge>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{channel.institution}</span>
                </span>
              </div>
              <CardTitle className="text-lg">{channel.name}</CardTitle>
              <CardDescription className="text-sm text-foreground/85">
                {channel.summary}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                asChild
                variant="outline"
                className="h-auto min-h-11 w-full justify-between"
              >
                <a
                  href={channel.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>{channel.ctaLabel}</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              </Button>
            </CardContent>
          </Card>
        ))}
      </section>

      <section aria-label="Status konsultasi profesional">
        <Card className="border-dashed bg-muted/30">
          <CardHeader className="gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">
                <Stethoscope className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                <span>Konsultasi Profesional (Tahap Lanjutan)</span>
              </Badge>
            </div>
            <CardTitle className="text-base">
              Direktori &amp; jadwal konselor terverifikasi belum dibuka
            </CardTitle>
            <CardDescription className="text-sm text-foreground/85">
              Pemesanan konsultasi langsung di dalam Pulih hanya akan dibuka
              setelah verifikasi izin praktik dan mitra layanan resmi selesai
              (tahap P1). Selama belum aktif, gunakan kanal resmi pemerintah di
              atas atau fitur{" "}
              <Link
                href="/jeda"
                className="font-medium text-foreground underline underline-offset-4"
              >
                Jeda
              </Link>{" "}
              untuk meredakan dorongan sesaat.
            </CardDescription>
          </CardHeader>
        </Card>
      </section>
    </div>
  );
}
