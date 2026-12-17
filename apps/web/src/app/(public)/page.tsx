import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ChevronRight, Plus } from "lucide-react";
import { HelpCta } from "@/components/shared/help-cta";
import { LottieAnimation } from "@/components/shared/lottie-animation";
import pulihJedaBreath from "@/components/shared/lottie-assets/pulih-jeda-breath.json";
import { Reveal } from "@/components/shared/reveal";
import { RoughHighlight } from "@/components/shared/rough-highlight";
import { ScrollExpandStage } from "@/components/shared/scroll-scrub";
import { SectionLabel } from "@/components/shared/section-label";
import { Button } from "@/components/ui/button";
import { ArticleCard } from "@/features/education/article-card";
import { HeroDevice } from "@/features/public/hero-device";
import {
  LandingInteractiveCalculator,
  LandingPillarsExplorer,
} from "@/features/public/landing-interactive";
import { PUBLIC_FAQ_ITEMS } from "@/features/public/official-help";
import { getArticles, type PublicArticleSummary } from "@/lib/api/education";

const RECOVERY_STAGES = [
  {
    number: "01",
    title: "Kendali perilaku",
    description:
      "Redakan dorongan sesaat lewat Jeda tanpa perlu login, lalu jaga ritme harianmu di Nyala. Hari yang terlewat dicatat apa adanya. Kekambuhan tidak menghapus kemajuanmu.",
  },
  {
    number: "02",
    title: "Peluang produktif",
    description:
      "Salurkan waktu luang ke pekerjaan sah berbasis keahlian di Karya. Kelayakan dinilai dari kemampuan kerja nyata, bukan dari angka streak.",
  },
  {
    number: "03",
    title: "Tata ulang finansial",
    description:
      "Catat pemasukan, pengeluaran, dan cicilan secara manual di ruang privat. Pokok utang selalu dicatat terpisah dari bunga dan tabungan.",
  },
] as const;

const ETHICS_PILLARS = [
  {
    title: "Tanpa jejak iklan",
    description:
      "Pulih bebas pelacak iklan pihak ketiga, tidak menjual data perilaku, dan menjaga data pemulihan terpisah per akun.",
  },
  {
    title: "Kontrol persetujuan jelas",
    description:
      "Refleksi tamu berjalan di memori perangkat. Untuk pengguna masuk, fitur sensitif hanya aktif dengan persetujuan yang dapat dicabut kapan saja.",
  },
  {
    title: "Rujukan resmi dan non-klinis",
    description:
      "Materi edukasi dan alur rujukan disusun tanpa bahasa yang menyalahkan, terhubung langsung ke kanal resmi pemerintah Indonesia.",
  },
] as const;

const INLINE_LINK_CLASS =
  "inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary underline decoration-primary/30 decoration-1 underline-offset-4 transition-colors hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

async function LatestEducationSection() {
  await connection();

  let latestArticles: PublicArticleSummary[] = [];
  let unavailable = false;
  try {
    const result = await getArticles({ limit: 3 });
    latestArticles = result.articles;
  } catch {
    unavailable = true;
  }

  if (latestArticles.length === 0 && !unavailable) return null;

  return (
    <section aria-labelledby="edukasi-terbaru" className="flex flex-col gap-6 sm:gap-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2.5">
          <SectionLabel>Artikel pilihan</SectionLabel>
          <h2
            id="edukasi-terbaru"
            className="max-w-2xl text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl"
          >
            Bacaan tenang untuk memahami kebiasaan dan pemulihan
          </h2>
        </div>
        <Link href="/edukasi" className={INLINE_LINK_CLASS}>
          Lihat pustaka lengkap
        </Link>
      </div>

      {unavailable ? (
        <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-6">
          <p className="text-base font-semibold text-foreground">
            Pustaka edukasi belum bisa dimuat
          </p>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Layanan artikel sedang tidak tersedia. Kamu tetap bisa memakai
            simulasi dana di bawah atau refleksi anonim di halaman skrining.
          </p>
        </div>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {latestArticles.map((article, index) => (
            <Reveal
              key={article.slug}
              as="li"
              delayMs={index * 80}
              className="min-w-0"
            >
              <ArticleCard article={article} />
            </Reveal>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function HomePage() {
  return (
    <div className="flex flex-col gap-16 sm:gap-20">
      <section className="grid items-center gap-8 border-b border-border/80 pb-10 sm:gap-12 sm:pb-12 lg:grid-cols-12">
        <div className="flex flex-col gap-6 sm:gap-8 lg:col-span-6">
          <div className="flex flex-col gap-4 sm:gap-5">
            <h1 className="font-display text-[2.125rem] font-bold leading-[1.08] tracking-[-0.03em] text-foreground sm:text-[3.25rem] sm:leading-[1.05] lg:text-[3.625rem]">
              <span className="hero-line-clip">
                <span className="hero-line-1">
                  Masa depan{" "}
                  <RoughHighlight
                    type="underline"
                    colorVar="--warm-cta"
                    strokeWidth={3}
                    padding={2}
                    delayMs={460}
                  >
                    bukan taruhan
                  </RoughHighlight>
                  .{" "}
                </span>
              </span>
              <span className="hero-line-clip">
                <span className="hero-line-2">
                  Pulih tenang, satu langkah setiap hari.
                </span>
              </span>
            </h1>
            <p className="hero-stagger-1 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
              Pendamping harian tanpa penghakiman untuk berhenti dari judi
              online, merapikan keuangan, dan kembali produktif.
            </p>
          </div>

          <div className="hero-stagger-2 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Button
              asChild
              className="min-h-12 w-full rounded-xl px-6 font-semibold sm:w-auto"
            >
              <Link href="/register">Mulai Pulih Gratis</Link>
            </Button>
            <HelpCta
              label="Butuh Jeda sekarang"
              variant="outline"
              className="min-h-12 w-full rounded-xl px-5 sm:w-auto"
            />
          </div>
        </div>

        <div className="lg:col-span-6">
          <HeroDevice />
        </div>
      </section>

      <Reveal as="section" aria-labelledby="apa-itu-jeda">
        <div className="flex flex-col gap-5 rounded-2xl border border-border/80 bg-card p-6 shadow-[var(--card-shadow)] sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-7">
          <div className="flex items-start gap-4 sm:items-center sm:gap-5">
            <LottieAnimation
              animationData={pulihJedaBreath}
              loop
              staticFrame={120}
              className="size-14 sm:size-16"
            />
            <div className="flex max-w-2xl flex-col gap-1.5">
              <h2
                id="apa-itu-jeda"
                className="text-lg font-bold tracking-tight text-foreground sm:text-xl"
              >
                Apa itu{" "}
                <RoughHighlight
                  type="highlight"
                  colorVar="--accent"
                  padding={3}
                  strokeWidth={2}
                  delayMs={200}
                >
                  Jeda
                </RoughHighlight>
                ?
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                Panduan napas dan pengalihan fokus singkat saat dorongan bermain
                muncul. Bisa dipakai langsung tanpa login, bahkan saat koneksi
                terputus.
              </p>
            </div>
          </div>

          <Button
            asChild
            variant="outline"
            className="min-h-11 w-full shrink-0 px-5 sm:w-auto"
          >
            <Link
              href="/jeda"
              className="inline-flex items-center justify-center gap-1.5"
            >
              <span>Buka panduan Jeda</span>
              <ChevronRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </Reveal>

      <section aria-labelledby="tiga-tahap" className="flex flex-col gap-6 sm:gap-8">
        <Reveal>
          <h2
            id="tiga-tahap"
            className="max-w-3xl text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl"
          >
            Menata ulang kebiasaan, membuka peluang kerja sah, dan merapikan
            kondisi keuangan dalam satu alur.
          </h2>
        </Reveal>

        <ol className="grid gap-5 sm:gap-6 md:grid-cols-3">
          {RECOVERY_STAGES.map((stage, index) => (
            <Reveal
              key={stage.number}
              as="li"
              delayMs={index * 90}
              className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-card p-6 shadow-[var(--card-shadow)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-[var(--card-shadow-hover)]"
            >
              <span className="font-display tabular-nums-idr text-3xl font-bold tracking-tight text-warm-cta">
                {stage.number}
              </span>
              <div className="flex flex-col gap-2">
                <h3 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
                  {stage.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {stage.description}
                </p>
              </div>
            </Reveal>
          ))}
        </ol>
      </section>

      <Reveal as="section" id="kalkulator" className="scroll-mt-24">
        <ScrollExpandStage>
          <div aria-label="Simulasi dana yang dapat dialihkan">
            <LandingInteractiveCalculator />
          </div>
        </ScrollExpandStage>
      </Reveal>

      <section aria-labelledby="lima-pilar" className="flex flex-col gap-6 sm:gap-8">
        <Reveal className="flex flex-col gap-2.5">
          <SectionLabel>Lima pilar</SectionLabel>
          <h2
            id="lima-pilar"
            className="text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl"
          >
            Lima pilar yang saling terhubung
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Pilih tiap pilar untuk melihat cara kerjanya dan batasan
            perlindungannya.
          </p>
        </Reveal>
        <Reveal delayMs={80}>
          <LandingPillarsExplorer />
        </Reveal>
      </section>

      <section
        aria-labelledby="privasi-etika"
        className="grid gap-8 rounded-2xl border border-border/80 bg-card p-6 shadow-[var(--card-shadow)] sm:p-8 lg:grid-cols-12 lg:gap-10 lg:p-10"
      >
        <Reveal className="flex flex-col gap-3 lg:col-span-5">
          <SectionLabel>Privasi dan etika</SectionLabel>
          <h2
            id="privasi-etika"
            className="scroll-mt-24 text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl"
          >
            Ruang aman yang menjaga privasi dan martabatmu.
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Setiap fitur dibuat dengan batasan yang terbuka sejak awal, tanpa
            iklan dan tanpa pelacakan diam-diam.
          </p>
        </Reveal>

        <ul className="flex flex-col divide-y divide-border/80 lg:col-span-7">
          {ETHICS_PILLARS.map((item, index) => (
            <Reveal
              key={item.title}
              as="li"
              delayMs={index * 80}
              className="flex flex-col gap-1.5 py-5 first:pt-0 last:pb-0"
            >
              <h3 className="text-base font-semibold text-foreground">
                {item.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </Reveal>
          ))}
        </ul>
      </section>

      <Suspense fallback={null}>
        <LatestEducationSection />
      </Suspense>

      <section
        id="faq"
        aria-labelledby="faq-judul"
        className="mx-auto flex w-full max-w-3xl flex-col gap-6 pb-2 sm:gap-8 sm:pb-6"
      >
        <Reveal className="flex flex-col items-center gap-2.5 text-center">
          <h2
            id="faq-judul"
            className="text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl"
          >
            Pertanyaan yang sering diajukan
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Ringkasan singkat mengenai privasi, cara kerja fitur, dan batasan
            layanan Pulih.
          </p>
        </Reveal>

        <Reveal delayMs={80} className="divide-y divide-border/80 border-y border-border/80">
          {PUBLIC_FAQ_ITEMS.map((item) => (
            <details key={item.id} className="group">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-5 text-left text-base font-semibold text-foreground transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                <span>{item.question}</span>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-[background-color,border-color,color,transform] duration-200 group-open:rotate-45 group-open:border-primary group-open:bg-primary group-open:text-primary-foreground">
                  <Plus className="size-4" aria-hidden="true" />
                </span>
              </summary>
              <div className="faq-answer pb-5 pr-10">
                <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                  {item.answer}
                </p>
              </div>
            </details>
          ))}
        </Reveal>
      </section>
    </div>
  );
}
