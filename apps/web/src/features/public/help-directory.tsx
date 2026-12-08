import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SectionLabel } from "@/components/shared/section-label";
import {
  OFFICIAL_HELP_CHANNELS,
  PRACTICAL_FIRST_STEPS,
} from "./official-help";

const CHANNEL_ACTIONS: Record<string, string> = {
  aduankonten: "Laporkan",
  cekrekening: "Periksa",
  sikapiuangmu: "Baca panduan",
};

const TEXT_LINK_CLASS =
  "inline-flex min-h-11 items-center text-sm font-medium text-primary underline decoration-primary/30 decoration-1 underline-offset-4 transition-colors hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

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
    <div className="flex flex-col gap-16 sm:gap-24">
      <section className="grid gap-12 border-b border-border pb-16 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-8">
          <SectionLabel>Bantuan resmi &amp; rujukan</SectionLabel>
          <h1 className="text-[2.5rem] font-bold leading-[1.05] tracking-[-0.02em] text-foreground sm:text-[3.5rem]">
            Bantuan resmi dan rujukan tepercaya saat kamu membutuhkannya.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Ketika kondisi terasa berat atau mendesak, kamu dapat langsung
            menghubungi layanan resmi negara dan tenaga profesional yang siap
            mendampingi dengan aman. Pulih bukan layanan terapi klinis maupun
            pengganti tenaga medis.
          </p>
        </div>

        <div className="flex flex-col gap-3 self-start rounded-lg border border-border p-6 lg:col-span-4">
          <p className="text-base font-semibold text-foreground">
            Layanan negara, bebas biaya awal
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Seluruh kanal rujukan resmi pemerintah Indonesia di bawah ini dapat
            diakses tanpa login dan tanpa biaya konsultasi awal.
          </p>
        </div>
      </section>

      <section aria-labelledby="prioritas-dukungan">
        <div className="grid items-center gap-10 rounded-lg bg-primary p-6 text-primary-foreground [--ring:var(--primary-foreground)] sm:p-10 lg:grid-cols-12">
          <div className="flex flex-col gap-5 lg:col-span-7">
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

          <div className="flex flex-col gap-3 lg:col-span-5">
            <p className="font-display text-xl font-semibold">
              {healingChannel.name}
            </p>
            <p className="text-sm text-primary-foreground/80">
              {healingChannel.institution}
            </p>
            <p className="text-sm leading-relaxed text-primary-foreground/80">
              {healingChannel.summary}
            </p>
            <Button
              asChild
              className="min-h-11 w-full bg-primary-foreground text-primary hover:bg-primary-foreground/90"
            >
              <a
                href={healingChannel.url}
                target="_blank"
                rel="noopener noreferrer"
                className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Buka {hostOf(healingChannel.url)}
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
      </section>

      <section aria-labelledby="direktori-nasional" className="flex flex-col gap-8">
        <div className="grid gap-3 lg:grid-cols-12">
          <h2
            id="direktori-nasional"
            className="text-2xl font-bold tracking-tight text-foreground lg:col-span-6"
          >
            Direktori Nasional
          </h2>
          <p className="text-sm text-muted-foreground lg:col-span-6">
            Pilih layanan resmi sesuai kebutuhanmu: pelaporan konten, verifikasi
            rekening, atau panduan pengelolaan keuangan.
          </p>
        </div>

        <ul className="flex flex-col border-t border-border">
          {otherChannels.map((channel) => (
            <li
              key={channel.id}
              className="grid gap-4 border-b border-border py-6 lg:grid-cols-12 lg:items-center"
            >
              <div className="flex flex-col gap-1 lg:col-span-4">
                <p className="text-xs text-muted-foreground">{channel.category}</p>
                <p className="text-lg font-semibold text-foreground">
                  {channel.name}
                </p>
                <p className="text-sm text-muted-foreground">
                  {channel.institution}
                </p>
                <p className="text-sm text-muted-foreground">
                  {hostOf(channel.url)}
                </p>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground lg:col-span-6">
                {channel.summary}
              </p>
              <div className="lg:col-span-2 lg:text-right">
                <a
                  href={channel.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={TEXT_LINK_CLASS}
                >
                  {CHANNEL_ACTIONS[channel.id] ?? "Buka"}
                </a>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="langkah-pertama" className="flex flex-col gap-8">
        <div className="flex flex-col gap-3">
          <h2
            id="langkah-pertama"
            className="max-w-2xl text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl"
          >
            Langkah pertama yang bisa dilakukan hari ini
          </h2>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Tidak perlu menyelesaikan semuanya sekaligus. Pilih satu langkah
            kecil yang paling mungkin kamu lakukan saat ini.
          </p>
        </div>

        <ol className="grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-3">
          {PRACTICAL_FIRST_STEPS.map((item) => (
            <li key={item.step} className="flex flex-col gap-2 bg-card p-6">
              <span className="tabular-nums-idr text-xs font-semibold text-muted-foreground">
                {item.step}
              </span>
              <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="catatan-transparan">
        <div className="grid gap-6 rounded-lg border border-border p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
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
          <div className="lg:col-span-3 lg:text-right">
            <Button asChild className="min-h-11 px-5">
              <Link href="/jeda">Buka panduan Jeda</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
