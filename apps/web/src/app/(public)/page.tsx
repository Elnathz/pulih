import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ChevronDown } from "lucide-react";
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
    <section aria-labelledby="edukasi-terbaru" className="flex flex-col gap-8">
      <div className="flex flex-col gap-3 border-t border-border pt-10 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-3">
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
        <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-6">
          <p className="text-base font-semibold text-foreground">
            Pustaka edukasi belum bisa dimuat
          </p>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Layanan artikel sedang tidak tersedia. Kamu tetap bisa membuka
            kalkulator dana dan refleksi anonim di halaman edukasi.
          </p>
        </div>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {latestArticles.map((article, index) => (
            <Reveal
              key={article.slug}
              as="li"
              delayMs={index * 70}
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
    <div className="flex flex-col gap-14 sm:gap-20">
      <section className="grid items-center gap-12 border-b border-border pb-16 lg:grid-cols-12">
        <div className="flex flex-col gap-8 lg:col-span-6">
          <div className="flex flex-col gap-5">
            <p className="text-sm font-medium text-muted-foreground">
              Untuk dewasa 18+ di Indonesia. Gratis dan privat.
            </p>
            <h1 className="text-[2.5rem] font-bold leading-[1.05] tracking-[-0.02em] text-foreground sm:text-[3.5rem]">
              Masa depan{" "}
              <span className="underline decoration-warm-cta/60 decoration-[3px] underline-offset-[6px]">
                bukan taruhan
              </span>
              . Pulih tenang, satu langkah setiap hari.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Ruang aman non-klinis untuk meredakan dorongan lewat Jeda, menjaga
              rutinitas di Nyala, mencatat keuangan secara privat, dan kembali
              produktif lewat Karya.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button asChild className="min-h-11 px-6">
              <Link href="/register">Mulai Pulih Gratis</Link>
            </Button>
            <HelpCta
              label="Butuh Jeda sekarang"
              variant="outline"
              className="min-h-11 px-5"
            />
          </div>

          <ul className="flex flex-wrap gap-x-6">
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

      <Reveal as="section" className="flex flex-col gap-10">
        <h2
          id="tiga-tahap"
          className="font-display max-w-3xl text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl"
        >
          Bukan sekadar menahan dorongan berjudi, tetapi membantu menata ulang
          kebiasaan, mencari peluang kerja nyata, dan merapikan kondisi keuangan.
        </h2>

        <ol className="grid gap-8 md:grid-cols-3 md:gap-10">
          {RECOVERY_STAGES.map((stage, index) => (
            <Reveal
              key={stage.number}
              as="li"
              delayMs={index * 80}
              className="flex flex-col gap-3 border-t border-border pt-6"
            >
              <span className="text-xs font-semibold tabular-nums-idr text-warm-cta">
                {stage.number}
              </span>
              <h3 className="text-xl font-bold tracking-tight text-foreground">
                {stage.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {stage.description}
              </p>
            </Reveal>
          ))}
        </ol>
      </Reveal>

      <Reveal as="section">
        <div aria-label="Simulasi dana yang dapat dialihkan">
          <LandingInteractiveCalculator />
        </div>
      </Reveal>

      <Reveal as="section" className="flex flex-col gap-8">
        <div className="flex flex-col gap-3">
          <SectionLabel>Lima pilar</SectionLabel>
          <h2
            id="lima-pilar"
            className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            Lima pilar yang saling terhubung
          </h2>
          <p className="max-w-2xl text-base text-muted-foreground">
            Pilih tiap pilar untuk melihat cara kerjanya dan batasan
            perlindungannya.
          </p>
        </div>
        <LandingPillarsExplorer />
      </Reveal>

      <Reveal
        as="section"
        className="grid gap-10 rounded-lg border border-border/70 bg-secondary/45 p-6 sm:p-10 lg:grid-cols-12"
      >
        <div className="flex flex-col gap-3 lg:col-span-4">
          <SectionLabel>Privasi dan etika</SectionLabel>
          <h2
            id="privasi-etika"
            className="font-display text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl"
          >
            Ruang aman yang menjaga privasi dan martabatmu.
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Setiap keputusan produk di Pulih dirancang tanpa penghakiman, tanpa
            pelacak iklan, dan transparan terhadap batasan non-klinis.
          </p>
        </div>

        <ul className="divide-y divide-border border-y border-border lg:col-span-8">
          {ETHICS_PILLARS.map((item) => (
            <li
              key={item.title}
              className="grid gap-2 py-6 sm:grid-cols-12 sm:gap-6"
            >
              <h3 className="text-base font-semibold text-foreground sm:col-span-4">
                {item.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground sm:col-span-8">
                {item.description}
              </p>
            </li>
          ))}
        </ul>
      </Reveal>

      <Suspense fallback={null}>
        <LatestEducationSection />
      </Suspense>

      <section
        id="faq"
        aria-labelledby="faq-judul"
        className="grid gap-10 border-t border-border pt-12 lg:grid-cols-12"
      >
        <div className="flex flex-col gap-3 lg:col-span-4">
          <SectionLabel>Pertanyaan umum</SectionLabel>
          <h2
            id="faq-judul"
            className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            Pertanyaan yang sering diajukan.
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Informasi singkat mengenai privasi, cara kerja fitur, dan batasan
            layanan Pulih.
          </p>
        </div>

        <div className="flex flex-col lg:col-span-8">
          {PUBLIC_FAQ_ITEMS.map((item) => (
            <details
              key={item.id}
              className="group border-b border-border first:border-t"
            >
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-base font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                <span>{item.question}</span>
                <ChevronDown
                  className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="max-w-2xl pb-5 text-sm leading-relaxed text-muted-foreground">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
