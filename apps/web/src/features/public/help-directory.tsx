import Link from "next/link";
import { ExternalLink, HeartHandshake, ShieldCheck } from "lucide-react";
import { Reveal } from "@/components/shared/reveal";
import { Button } from "@/components/ui/button";
import {
  OFFICIAL_HELP_CHANNELS,
  PRACTICAL_FIRST_STEPS,
} from "./official-help";

const CHANNEL_ACTIONS: Record<string, string> = {
  aduankonten: "Laporkan",
  cekrekening: "Periksa",
  sikapiuangmu: "Baca panduan",
};

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

export function HelpDirectory() {
  const [healingChannel, ...otherChannels] = OFFICIAL_HELP_CHANNELS;

  return (
    <div className="flex flex-col gap-14 sm:gap-24">
      <section className="grid gap-8 border-b border-border pb-12 sm:gap-12 sm:pb-16 lg:grid-cols-12">
        <div className="hero-stagger-1 flex flex-col gap-4 sm:gap-5 lg:col-span-8">
          <p className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground">
            <HeartHandshake className="size-3.5 text-primary" aria-hidden="true" />
            Bantuan Resmi &amp; Rujukan
          </p>
          <h1 className="font-display text-[2rem] font-bold leading-[1.08] tracking-[-0.025em] text-foreground sm:text-[3.25rem] sm:leading-[1.05] lg:text-[3.5rem]">
            Bantuan resmi dan rujukan tepercaya saat kamu membutuhkannya.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Ketika kondisi terasa berat atau mendesak, kamu dapat langsung
            menghubungi layanan resmi negara dan tenaga profesional yang siap
            mendampingi dengan aman. Pulih bukan layanan terapi klinis maupun
            pengganti tenaga medis.
          </p>
        </div>

        <div className="hero-stagger-2 flex flex-col gap-3 self-start rounded-xl border border-border bg-card p-5 sm:p-6 lg:col-span-4">
          <span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-primary">
            <ShieldCheck className="size-4" aria-hidden="true" />
          </span>
          <p className="text-base font-semibold text-foreground">
            Layanan negara, bebas biaya awal
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Seluruh kanal rujukan resmi pemerintah Indonesia di bawah ini dapat
            diakses tanpa login dan tanpa biaya konsultasi awal.
          </p>
        </div>
      </section>

      <Reveal as="section">
        <div
          aria-labelledby="prioritas-dukungan"
          className="grid items-center gap-8 rounded-2xl bg-primary p-6 text-primary-foreground [--ring:var(--primary-foreground)] sm:gap-10 sm:p-10 lg:grid-cols-12"
        >
          <div className="flex flex-col gap-4 sm:gap-5 lg:col-span-7">
            <p className="text-xs font-semibold text-primary-foreground/75">
              Rujukan konseling resmi
            </p>
            <h2
              id="prioritas-dukungan"
              className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl"
            >
              Layanan Konseling Kemenkes RI Healing119
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-primary-foreground/85 sm:text-base">
              Jika dorongan terasa terlalu kuat atau pikiran terasa penuh, kamu
              bisa merujuk ke layanan konseling psikologis resmi Kementerian
              Kesehatan. Kamu tidak harus melewatinya sendiri.
            </p>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-primary-foreground/20 bg-primary-foreground/5 p-5 sm:p-6 lg:col-span-5">
            <p className="font-display text-xl font-semibold">
              {healingChannel.name}
            </p>
            <p className="text-sm text-primary-foreground/80">
              {healingChannel.institution}
            </p>
            <p className="text-sm leading-relaxed text-primary-foreground/85">
              {healingChannel.summary}
            </p>
            <div className="mt-1 flex flex-col gap-2.5">
              <Button
                asChild
                className="min-h-11 w-full bg-primary-foreground text-primary hover:bg-primary-foreground/90"
              >
                <a
                  href={healingChannel.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span>Buka {hostOf(healingChannel.url)}</span>
                  <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
                </a>
              </Button>
              <Button
                asChild
                variant="outline"
                className="min-h-11 w-full border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
              >
                <Link href="/jeda">Buka panduan Jeda</Link>
              </Button>
            </div>
          </div>
        </div>
      </Reveal>

      <section aria-labelledby="direktori-nasional" className="flex flex-col gap-8">
        <Reveal className="grid gap-3 lg:grid-cols-12">
          <h2
            id="direktori-nasional"
            className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:col-span-6"
          >
            Direktori Nasional
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground lg:col-span-6">
            Pilih layanan resmi sesuai kebutuhanmu: pelaporan konten, verifikasi
            rekening, atau panduan pengelolaan keuangan.
          </p>
        </Reveal>

        <ul className="flex flex-col gap-3">
          {otherChannels.map((channel, index) => (
            <Reveal
              key={channel.id}
              as="li"
              delayMs={index * 70}
              className="grid gap-4 rounded-xl border border-border bg-card p-5 transition-[border-color] duration-150 hover:border-primary/30 sm:p-6 lg:grid-cols-12 lg:items-center"
            >
              <div className="flex flex-col gap-1 lg:col-span-4">
                <p className="text-xs font-medium text-warm-cta">
                  {channel.category}
                </p>
                <p className="text-lg font-semibold text-foreground">
                  {channel.name}
                </p>
                <p className="text-sm text-muted-foreground">
                  {channel.institution}
                </p>
                <p className="text-xs text-muted-foreground">
                  {hostOf(channel.url)}
                </p>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground lg:col-span-6">
                {channel.summary}
              </p>
              <div className="lg:col-span-2 lg:flex lg:justify-end">
                <Button
                  asChild
                  variant="outline"
                  className="min-h-11 w-full px-4 sm:w-auto"
                >
                  <a
                    href={channel.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2"
                  >
                    <span>{CHANNEL_ACTIONS[channel.id] ?? "Buka"}</span>
                    <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </Button>
              </div>
            </Reveal>
          ))}
        </ul>
      </section>

      <section aria-labelledby="langkah-pertama" className="flex flex-col gap-8">
        <Reveal className="flex flex-col gap-3">
          <h2
            id="langkah-pertama"
            className="max-w-2xl text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl"
          >
            Langkah pertama yang bisa dilakukan hari ini
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Tidak perlu menyelesaikan semuanya sekaligus. Pilih satu langkah
            kecil yang paling mungkin kamu lakukan saat ini.
          </p>
        </Reveal>

        <ol className="grid gap-5 md:grid-cols-3 md:gap-6">
          {PRACTICAL_FIRST_STEPS.map((item, index) => (
            <Reveal
              key={item.step}
              as="li"
              delayMs={index * 80}
              className="flex flex-col gap-3 rounded-xl border border-border bg-card p-6"
            >
              <span className="tabular-nums-idr inline-flex size-8 items-center justify-center rounded-lg bg-secondary text-xs font-semibold text-primary">
                {item.step}
              </span>
              <h3 className="text-base font-semibold text-foreground">
                {item.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </Reveal>
          ))}
        </ol>
      </section>

      <Reveal as="section">
        <div
          aria-labelledby="catatan-transparan"
          className="grid gap-6 rounded-2xl border border-border/80 bg-muted/50 p-6 sm:p-8 lg:grid-cols-12 lg:items-center"
        >
          <div className="flex flex-col gap-2 lg:col-span-9">
            <h2
              id="catatan-transparan"
              className="text-base font-semibold text-foreground"
            >
              Catatan transparan tentang Pulih
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Pulih adalah ruang pendamping mandiri untuk membantu individu
              dewasa (18+) memahami dan mengurangi kebiasaan berjudi. Pulih
              bukan layanan diagnosis klinis, bukan pengganti psikolog atau
              psikiater, dan bukan layanan gawat darurat medis. Direktori
              konselor terverifikasi di dalam Pulih belum dibuka (tahap P1).
              Dalam situasi darurat fisik atau krisis berat, segera hubungi
              layanan gawat darurat resmi atau fasilitas kesehatan terdekat.
            </p>
          </div>
          <div className="lg:col-span-3 lg:flex lg:justify-end">
            <Button asChild className="min-h-11 w-full px-5 sm:w-auto">
              <Link href="/jeda">Buka panduan Jeda</Link>
            </Button>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
