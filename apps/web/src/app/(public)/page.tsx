import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  Briefcase,
  HeartHandshake,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Wallet,
  Wind,
} from "lucide-react";
import { HelpCta } from "@/components/shared/help-cta";
import { Reveal } from "@/components/shared/reveal";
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
    icon: Wind,
    description:
      "Redakan dorongan sesaat lewat Jeda tanpa perlu login, lalu jaga ritme harianmu di Nyala. Hari yang terlewat dicatat apa adanya. Kekambuhan tidak menghapus kemajuanmu.",
  },
  {
    number: "02",
    title: "Peluang produktif",
    icon: Briefcase,
    description:
      "Salurkan waktu luang ke pekerjaan sah berbasis keahlian di Karya. Kelayakan dinilai dari kemampuan kerja nyata, bukan dari angka streak.",
  },
  {
    number: "03",
    title: "Tata ulang finansial",
    icon: Wallet,
    description:
      "Catat pemasukan, pengeluaran, dan cicilan secara manual di ruang privat. Pokok utang selalu dicatat terpisah dari bunga dan tabungan.",
  },
] as const;

const ETHICS_PILLARS = [
  {
    title: "Tanpa jejak iklan",
    icon: ShieldCheck,
    description:
      "Pulih bebas pelacak iklan pihak ketiga, tidak menjual data perilaku, dan menjaga data pemulihan terpisah per akun.",
  },
  {
    title: "Kontrol persetujuan jelas",
    icon: SlidersHorizontal,
    description:
      "Refleksi tamu berjalan di memori perangkat. Untuk pengguna masuk, fitur sensitif hanya aktif dengan persetujuan yang dapat dicabut kapan saja.",
  },
  {
    title: "Rujukan resmi dan non-klinis",
    icon: HeartHandshake,
    description:
      "Materi edukasi dan alur rujukan disusun tanpa bahasa yang menyalahkan, terhubung langsung ke kanal resmi pemerintah Indonesia.",
  },
] as const;

const HERO_LINKS = [
  { href: "/skrining", label: "Kenali Diri (Anonim)" },
  { href: "/edukasi", label: "Kenali Judol" },
  { href: "/bantuan", label: "Bantuan Resmi" },
] as const;

const INLINE_LINK_CLASS =
  "inline-flex min-h-11 items-center text-sm font-medium text-primary underline decoration-primary/30 decoration-1 underline-offset-4 transition-colors hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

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
            Layanan artikel sedang tidak tersedia. Kamu tetap bisa membuka
            kalkulator dana dan refleksi anonim di halaman edukasi.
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
        <div className="flex flex-col gap-6 sm:gap-7 lg:col-span-6">
          <div className="flex flex-col gap-4">
            <h1 className="font-display text-[2rem] font-bold leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[3.25rem] sm:leading-[1.06] lg:text-[3.5rem]">
              <span className="hero-line-clip">
                <span className="hero-line-1">
                  Masa depan{" "}
                  <span className="hero-underline">bukan taruhan</span>.{" "}
                </span>
              </span>
              <span className="hero-line-clip">
                <span className="hero-line-2">
                  Pulih tenang, satu langkah setiap hari.
                </span>
              </span>
            </h1>
            <p className="hero-stagger-1 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Ruang aman non-klinis untuk meredakan dorongan lewat Jeda, menjaga
              rutinitas di Nyala, mencatat keuangan secara privat, dan kembali
              produktif lewat Karya.
            </p>
          </div>

          <div className="hero-stagger-2 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Button
              asChild
              className="min-h-11 w-full rounded-xl px-6 font-semibold sm:w-auto"
            >
              <Link href="/register">Mulai Pulih Gratis</Link>
            </Button>
            <HelpCta
              label="Butuh Jeda sekarang"
              variant="outline"
              className="min-h-11 w-full rounded-xl px-5 sm:w-auto"
            />
          </div>

          <ul className="hero-stagger-3 flex flex-wrap gap-x-5 gap-y-1 sm:gap-x-6">
            {HERO_LINKS.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={INLINE_LINK_CLASS}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-6">
          <HeroDevice />
        </div>
      </section>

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
          {RECOVERY_STAGES.map((stage, index) => {
            const Icon = stage.icon;
            return (
              <Reveal
                key={stage.number}
                as="li"
                delayMs={index * 90}
                className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-card p-6 transition-[border-color,box-shadow] duration-200 hover:border-primary/30"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="tabular-nums-idr text-xs font-semibold text-warm-cta">
                    {stage.number}
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  <h3 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
                    {stage.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {stage.description}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </ol>
      </section>

      <Reveal as="section" className="scroll-mt-24">
        <div aria-label="Simulasi dana yang dapat dialihkan">
          <LandingInteractiveCalculator />
        </div>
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
        className="flex flex-col gap-6 rounded-2xl border border-border/80 bg-muted/50 p-6 sm:gap-8 sm:p-8 lg:p-10"
      >
        <Reveal>
          <h2
            id="privasi-etika"
            className="max-w-2xl text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl"
          >
            Ruang aman yang menjaga privasi dan martabatmu.
          </h2>
        </Reveal>

        <div className="grid gap-5 sm:gap-6 md:grid-cols-3">
          {ETHICS_PILLARS.map((item, index) => {
            const Icon = item.icon;
            return (
              <Reveal
                key={item.title}
                delayMs={index * 90}
                className="flex flex-col gap-3 border-t border-border/80 pt-5"
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-card text-primary ring-1 ring-border">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <h3 className="text-base font-semibold text-foreground">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </Reveal>
            );
          })}
        </div>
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

        <div className="divide-y divide-border/80 border-y border-border/80">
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
        </div>
      </section>
    </div>
  );
}
