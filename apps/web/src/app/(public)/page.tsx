import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, ArrowUpRight, ChevronDown, ShieldCheck } from "lucide-react";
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
import {
  OFFICIAL_HELP_CHANNELS,
  PUBLIC_FAQ_ITEMS,
} from "@/features/public/official-help";
import { getArticles, type PublicArticleSummary } from "@/lib/api/education";

const RECOVERY_STEPS = [
  {
    step: "Langkah 1 · Kesadaran",
    title: "Pahami pola & kenali diri secara anonim",
    description:
      "Baca edukasi faktual tentang cara kerja judi online dan jalani refleksi Kenali Diri langsung di perangkat Anda tanpa mengirim jawaban ke server.",
    href: "/skrining",
    cta: "Mulai refleksi anonim",
  },
  {
    step: "Langkah 2 · Stabilitas Harian",
    title: "Tahan dorongan lewat Jeda & check-in Nyala",
    description:
      "Saat dorongan muncul, buka panduan Jeda tanpa timer paksa. Setelah masuk akun, catat check-in harian dan pemicu di Nyala serta Dashboard.",
    href: "/jeda",
    cta: "Buka panduan Jeda",
  },
  {
    step: "Langkah 3 · Pemulihan Ekonomi",
    title: "Tata keuangan manual & peluang kerja Karya",
    description:
      "Catat arus keluar-masuk dan sasaran utang secara mandiri, lalu jelajahi tugas sah dari mitra terverifikasi tanpa biaya pendaftaran maupun dompet digital.",
    href: "/edukasi",
    cta: "Pelajari edukasi & kalkulator",
  },
] as const;

function LandingGeometricIllustration() {
  return (
    <div className="flex items-center justify-center rounded-xl border border-border bg-muted/30 p-6">
      <svg
        viewBox="0 0 320 220"
        className="h-auto w-full max-w-xs text-foreground"
        role="img"
        aria-label="Ilustrasi geometris langkah bertahap menuju pemulihan yang stabil"
      >
        <rect
          x="20"
          y="156"
          width="76"
          height="36"
          rx="10"
          fill="var(--secondary)"
          stroke="var(--border)"
          strokeWidth="1.5"
        />
        <rect
          x="108"
          y="114"
          width="92"
          height="78"
          rx="12"
          fill="var(--muted)"
          stroke="var(--border)"
          strokeWidth="1.5"
        />
        <rect
          x="212"
          y="60"
          width="88"
          height="132"
          rx="14"
          fill="var(--primary)"
          fillOpacity="0.14"
          stroke="var(--primary)"
          strokeWidth="2"
        />
        <circle cx="256" cy="40" r="14" fill="var(--primary)" fillOpacity="0.22" />
        <circle cx="256" cy="40" r="6" fill="var(--primary)" />
        <path
          d="M52 140 C 94 118, 134 96, 178 74 C 204 61, 224 51, 240 45"
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="6 6"
        />
      </svg>
    </div>
  );
}

async function LatestEducationSection() {
  await connection();

  let latestArticles: PublicArticleSummary[];
  try {
    const result = await getArticles({ limit: 3 });
    latestArticles = result.articles;
  } catch {
    return null;
  }

  if (latestArticles.length === 0) return null;

  return (
    <section aria-labelledby="edukasi-terbaru" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="edukasi-terbaru"
            className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
          >
            Bacaan edukasi terbaru
          </h2>
          <p className="text-sm text-muted-foreground">
            Ringkasan artikel terpublikasi dari modul Kenali Judol.
          </p>
        </div>
        <Link
          href="/edukasi"
          className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-foreground underline underline-offset-4"
        >
          <span>Lihat semua artikel</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {latestArticles.map((article) => (
          <Card key={article.slug} className="flex flex-col justify-between">
            <CardHeader className="gap-2">
              <Badge variant="secondary" className="w-fit">
                {article.category.name}
              </Badge>
              <CardTitle className="text-base">{article.title}</CardTitle>
              <CardDescription className="text-sm text-foreground/85">
                {article.summary}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link
                href={`/edukasi/${article.slug}`}
                className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-foreground underline underline-offset-4"
              >
                <span>Baca selengkapnya</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <div className="flex flex-col gap-12">
      <section className="grid items-center gap-8 rounded-xl border border-border bg-card p-6 sm:p-10 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">Pendamping Pemulihan Non-Klinis</Badge>
            <Badge variant="outline">Terbuka &amp; gratis tanpa login</Badge>
          </div>

          <div className="flex max-w-2xl flex-col gap-3">
            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Mulai kembali, satu langkah setiap hari.
            </h1>
            <p className="text-base text-muted-foreground">
              Masa depan bukan taruhan. Pulih membantu langkah pemulihan dari judi
              online lewat edukasi faktual, intervensi cepat Jeda, check-in
              harian Nyala, dan peluang kerja sah melalui Karya.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <HelpCta label="Butuh Jeda sekarang" />
            <Button asChild variant="outline" className="min-h-11">
              <Link href="/skrining">Kenali Diri (Anonim)</Link>
            </Button>
            <Button asChild variant="ghost" className="min-h-11">
              <Link href="/edukasi">Kenali Judol</Link>
            </Button>
          </div>

          <p className="text-xs text-muted-foreground">
            Butuh rujukan resmi sekarang? Buka{" "}
            <Link
              href="/bantuan"
              className="font-medium text-foreground underline underline-offset-4"
            >
              direktori Bantuan Resmi
            </Link>{" "}
            atau baca{" "}
            <a
              href="#faq"
              className="font-medium text-foreground underline underline-offset-4"
            >
              pertanyaan umum (FAQ)
            </a>
            .
          </p>
        </div>

        <div className="lg:col-span-5">
          <LandingGeometricIllustration />
        </div>
      </section>

      <section aria-labelledby="langkah-pemulihan" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2
            id="langkah-pemulihan"
            className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
          >
            Tiga langkah bertahap di Pulih
          </h2>
          <p className="text-sm text-muted-foreground">
            Dari kesadaran tanpa menghakimi, menjaga ritme harian, hingga menata
            ulang kemandirian ekonomi.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {RECOVERY_STEPS.map((item) => (
            <Card key={item.title} className="flex flex-col justify-between">
              <CardHeader className="gap-2">
                <Badge variant="outline" className="w-fit">
                  {item.step}
                </Badge>
                <CardTitle className="text-lg">{item.title}</CardTitle>
                <CardDescription className="text-sm text-foreground/85">
                  {item.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link
                  href={item.href}
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span>{item.cta}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <Suspense fallback={null}>
        <LatestEducationSection />
      </Suspense>

      <section
        aria-labelledby="bantuan-resmi-ringkas"
        className="flex flex-col gap-4 rounded-xl border border-border bg-muted/30 p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex max-w-2xl flex-col gap-1">
            <h2
              id="bantuan-resmi-ringkas"
              className="text-xl font-semibold tracking-tight text-foreground"
            >
              Kanal bantuan &amp; pelaporan resmi
            </h2>
            <p className="text-sm text-muted-foreground">
              Terbuka kapan saja tanpa akun. Pulih menghubungkan Anda ke layanan
              resmi pemerintah Indonesia untuk dukungan krisis dan pelaporan situs.
            </p>
          </div>
          <Button asChild variant="outline" className="min-h-11">
            <Link href="/bantuan">Buka semua direktori bantuan</Link>
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {OFFICIAL_HELP_CHANNELS.slice(0, 2).map((channel) => (
            <Card key={channel.id}>
              <CardHeader className="gap-2">
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{channel.institution}</span>
                </span>
                <CardTitle className="text-base">{channel.name}</CardTitle>
                <CardDescription className="text-sm text-foreground/85">
                  {channel.summary}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <a
                  href={channel.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span>{channel.ctaLabel}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section id="faq" aria-labelledby="faq-judul" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2
            id="faq-judul"
            className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
          >
            Pertanyaan yang sering diajukan (FAQ)
          </h2>
          <p className="text-sm text-muted-foreground">
            Penjelasan singkat mengenai privasi, batas layanan non-klinis, dan
            cara kerja Pulih.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {PUBLIC_FAQ_ITEMS.map((item) => (
            <details
              key={item.id}
              className="group rounded-lg border border-border bg-card px-4 py-1"
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-2 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                <span>{item.question}</span>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="pb-4 pt-1 text-sm leading-relaxed text-muted-foreground">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
