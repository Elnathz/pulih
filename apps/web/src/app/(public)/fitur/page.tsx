import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Calculator,
  Check,
  Flame,
  Layers,
  MessageSquare,
  Wallet,
  Wind,
} from "lucide-react";
import { HelpCta } from "@/components/shared/help-cta";
import { Reveal } from "@/components/shared/reveal";
import { SectionLabel } from "@/components/shared/section-label";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Fitur · Pulih",
  description:
    "Mengenal alat bantu pemulihan Pulih: Jeda, Nyala, Keuangan privat, Karya, Kenali Diri, serta batas peran non-klinis.",
};

const HERO_OVERVIEW = [
  {
    icon: Wind,
    title: "Jeda cepat tanpa akun",
    detail: "Atur napas atau langsung cari langkah saat dorongan berjudi muncul.",
  },
  {
    icon: Flame,
    title: "Nyala tanpa hukuman reset",
    detail: "Catat rutinitas jujur; hari berat tidak menghapus riwayatmu.",
  },
  {
    icon: Wallet,
    title: "Keuangan privat & Karya sah",
    detail: "Pisahkan pokok utang secara manual dan akses peluang kerja nyata.",
  },
] as const;

const NYALA_DAYS = [
  { day: "Sel", date: "25", state: "done" },
  { day: "Rab", date: "26", state: "done" },
  { day: "Kam", date: "27", state: "missed" },
  { day: "Jum", date: "28", state: "done" },
  { day: "Sab", date: "29", state: "done" },
  { day: "Min", date: "30", state: "done" },
  { day: "Sen", date: "01", state: "today" },
] as const;

const SUPPORT_TOOLS = [
  {
    index: "05",
    label: "Kalkulator & refleksi",
    icon: Calculator,
    title: "Hitung dampak dana & refleksi kondisi diri",
    description:
      "Simulasi perhitungan dana yang bisa dialihkan dan refleksi diri anonim yang berjalan sepenuhnya di perangkatmu, tanpa jawaban dikirim ke server.",
    href: "/kalkulator",
    cta: "Coba kalkulator",
  },
  {
    index: "06",
    label: "Ruang Cerita & laporan",
    icon: MessageSquare,
    title: "Berbagi cerita aman & kanal pelaporan resmi",
    description:
      "Ruang berbagi cerita yang dimoderasi ketat, dilengkapi tautan langsung ke AduanKonten.id, CekRekening.id, dan rujukan krisis resmi.",
    href: "/bantuan",
    cta: "Akses kanal aman",
  },
] as const;

const BOUNDARY_NOTES = [
  "Bukan Layanan Medis",
  "Bukan Dompet Digital atau Escrow",
  "Bukan Alat Pengawasan",
] as const;

const INLINE_LINK_CLASS =
  "inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-medium text-primary underline decoration-primary/30 decoration-1 underline-offset-4 transition-colors hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function NyalaWeekPreview() {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">Ritme 7 hari terakhir</span>
        <span className="rounded-full bg-secondary px-2.5 py-0.5 font-medium text-primary">
          Laporan sendiri
        </span>
      </div>
      <ul className="grid grid-cols-7 gap-1.5">
        {NYALA_DAYS.map((item) => (
          <li
            key={item.date}
            className="flex flex-col items-center gap-2 rounded-xl bg-muted/60 py-2.5"
          >
            <span
              className={cn(
                "flex flex-col items-center text-[11px] font-medium leading-tight",
                item.state === "today" ? "text-warm-cta" : "text-muted-foreground",
              )}
            >
              <span>{item.day}</span>
              <span className="tabular-nums-idr text-[10px] opacity-80">
                {item.date}
              </span>
            </span>
            <span
              className={cn(
                "flex size-7 items-center justify-center rounded-full",
                item.state === "done" && "bg-primary text-primary-foreground",
                item.state === "missed" && "border border-border bg-card",
                item.state === "today" &&
                  "border border-dashed border-warm-cta/70 bg-warm-cta/5",
              )}
            >
              {item.state === "done" ? (
                <Check className="size-3.5" aria-hidden="true" />
              ) : null}
              {item.state === "missed" ? (
                <span aria-hidden="true" className="h-px w-2.5 bg-muted-foreground/60" />
              ) : null}
              {item.state === "today" ? (
                <span aria-hidden="true" className="size-1.5 rounded-full bg-warm-cta/70" />
              ) : null}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
        <span>Sen 01: Provisional</span>
        <span>Hari berat tetap dihitung sebagai proses</span>
      </div>
    </div>
  );
}

export default function FiturPage() {
  return (
    <div className="flex flex-col gap-16 sm:gap-24">
      <section className="grid items-end gap-10 border-b border-border pb-12 sm:pb-16 lg:grid-cols-12 lg:gap-12">
        <div className="hero-stagger-1 flex flex-col gap-6 lg:col-span-7">
          <div className="flex flex-col gap-4 sm:gap-5">
            <p className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground">
              <Layers className="size-3.5 text-primary" aria-hidden="true" />
              Fitur &amp; Alat Pemulihan
            </p>
            <h1 className="font-display text-[2rem] font-bold leading-[1.08] tracking-[-0.025em] text-foreground sm:text-[3.25rem] sm:leading-[1.05] lg:text-[3.5rem]">
              Ruang kerja tenang untuk menata ulang kendali diri.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Dirancang tanpa tekanan dan tanpa hukuman saat hari terasa berat.
              Fokus pada tiga hal: meredakan dorongan, merapikan catatan dana,
              dan kembali produktif.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Button asChild className="min-h-11 w-full px-6 sm:w-auto">
              <a href="#ekosistem">Jelajahi ekosistem</a>
            </Button>
            <Button
              asChild
              variant="outline"
              className="min-h-11 w-full px-6 sm:w-auto"
            >
              <Link href="/bantuan">Buka Bantuan Resmi</Link>
            </Button>
          </div>
        </div>

        <ul className="hero-stagger-2 flex flex-col divide-y divide-border border-t border-border pt-2 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          {HERO_OVERVIEW.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.title}
                className="flex items-start gap-3.5 py-4 first:pt-0 last:pb-0"
              >
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold text-foreground">
                    {item.title}
                  </span>
                  <span className="text-sm leading-relaxed text-muted-foreground">
                    {item.detail}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <Reveal as="section">
        <div
          aria-labelledby="jeda"
          className="grid items-stretch gap-8 rounded-2xl bg-primary p-6 text-primary-foreground [--ring:var(--primary-foreground)] sm:gap-10 sm:p-10 lg:grid-cols-12"
        >
          <div className="flex flex-col justify-between gap-8 lg:col-span-6 lg:py-1">
            <div className="flex flex-col gap-5">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary-foreground/15">
                  <Wind className="size-4" aria-hidden="true" />
                </span>
                <p className="text-xs font-semibold text-primary-foreground/75">
                  Saat dorongan muncul
                </p>
              </div>
              <h2
                id="jeda"
                className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl"
              >
                Jeda
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-primary-foreground/85 sm:text-base">
                Atur napas sebentar, lalu pilih yang memicu doronganmu untuk
                melihat langkah yang bisa dicoba. Kamu bisa mulai tanpa akun.
              </p>
              <div>
                <HelpCta label="Coba Jeda" className="min-h-11 w-full px-5 sm:w-auto" />
              </div>
            </div>

            <ul className="flex flex-col gap-2.5 border-t border-primary-foreground/15 pt-5 text-sm text-primary-foreground/85">
              <li className="flex items-center gap-2.5">
                <Check className="size-4 shrink-0 text-primary-foreground/75" aria-hidden="true" />
                <span>Terbuka tanpa login dan tetap berjalan saat luring</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="size-4 shrink-0 text-primary-foreground/75" aria-hidden="true" />
                <span>Latihan napas boleh dilewati kapan saja</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="size-4 shrink-0 text-primary-foreground/75" aria-hidden="true" />
                <span>Riwayat sesi hanya disimpan bila kamu menyetujuinya</span>
              </li>
            </ul>
          </div>

          <div className="relative isolate grid min-h-52 content-center justify-items-center gap-2 overflow-hidden rounded-xl border border-primary-foreground/20 px-5 py-8 text-center lg:col-span-6">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 grid place-items-center">
              <div className="grid size-52 place-items-center rounded-full bg-primary-foreground/8 sm:size-64">
                <div className="grid size-40 place-items-center rounded-full bg-primary-foreground/8 sm:size-48">
                  <div className="size-28 rounded-full bg-primary-foreground/8 sm:size-32" />
                </div>
              </div>
            </div>
            <p className="text-2xl font-semibold tracking-tight">Atur napas dulu</p>
            <p className="text-sm text-primary-foreground/85">Cuplikan latihan napas di Jeda</p>
          </div>
        </div>
      </Reveal>

      <section
        id="ekosistem"
        aria-label="Alat inti"
        className="flex flex-col gap-12 scroll-mt-24 sm:gap-16"
      >
        <Reveal className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col gap-4 lg:col-span-5">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-primary">
                <Flame className="size-4" aria-hidden="true" />
              </span>
              <p className="text-xs font-semibold text-warm-cta">02 / Nyala</p>
            </div>
            <h2 className="text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
              Catat kondisi harian tanpa takut mengulang dari nol
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Tulis suasana hati dan pemicu secara jujur. Hari yang berat tidak
              akan menghapus catatan kemajuanmu sebelumnya.
            </p>
            <Link href="/check-in" className={INLINE_LINK_CLASS}>
              <span>Lihat Nyala</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="lg:col-span-7">
            <NyalaWeekPreview />
          </div>
        </Reveal>

        <Reveal
          className="grid items-center gap-8 border-t border-border pt-12 lg:grid-cols-12 lg:gap-12 sm:pt-16"
        >
          <div
            id="keuangan"
            className="flex flex-col gap-4 scroll-mt-24 lg:order-2 lg:col-span-5"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-primary">
                <Wallet className="size-4" aria-hidden="true" />
              </span>
              <p className="text-xs font-semibold text-warm-cta">
                03 / Keuangan privat
              </p>
            </div>
            <h2 className="text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
              Catat keluar-masuk dana secara mandiri
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Pisahkan cicilan pokok utang dari bunga dan pantau dana darurat.
              Semua dicatat manual per akun tanpa menghubungkan rekening bank.
            </p>
            <Link href="/keuangan" className={INLINE_LINK_CLASS}>
              <span>Lihat Keuangan</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="lg:order-1 lg:col-span-7">
            <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">
                  Ringkasan bulan ini
                </span>
                <span className="rounded-full bg-secondary px-2.5 py-0.5 font-medium text-primary">
                  Contoh catatan manual
                </span>
              </div>
              <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1 rounded-xl bg-muted/60 p-4">
                  <dt className="text-xs text-muted-foreground">
                    Sisa pokok utang
                  </dt>
                  <dd className="tabular-nums-idr text-xl font-bold text-foreground">
                    Rp 4.250.000
                  </dd>
                  <dd className="text-xs text-muted-foreground">
                    Bunga dicatat terpisah
                  </dd>
                </div>
                <div className="flex flex-col gap-1 rounded-xl bg-muted/60 p-4">
                  <dt className="text-xs text-muted-foreground">
                    Dana darurat
                  </dt>
                  <dd className="tabular-nums-idr text-xl font-bold text-foreground">
                    Rp 1.350.000
                  </dd>
                  <dd className="text-xs text-muted-foreground">
                    45% dari target
                  </dd>
                </div>
              </dl>
              <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
                Angka contoh untuk ilustrasi, bukan data akunmu.
              </p>
            </div>
          </div>
        </Reveal>

        <Reveal className="grid items-center gap-8 border-t border-border pt-12 lg:grid-cols-12 lg:gap-12 sm:pt-16">
          <div className="flex flex-col gap-4 lg:col-span-5">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-primary">
                <Briefcase className="size-4" aria-hidden="true" />
              </span>
              <p className="text-xs font-semibold text-warm-cta">04 / Karya</p>
            </div>
            <h2 className="text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
              Pekerjaan nyata berbasis keahlian, tanpa deposit
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Kerjakan tugas dari mitra terverifikasi sesuai kemampuanmu.
              Kelayakan dinilai dari hasil kerja nyata, bukan angka streak, dan
              pembayaran dilakukan langsung oleh mitra tanpa saldo dompet.
            </p>
            <Link href="/karya" className={INLINE_LINK_CLASS}>
              <span>Lihat ruang Karya</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="lg:col-span-7">
            <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card sm:flex-row">
              <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-secondary sm:aspect-auto sm:w-48 md:w-52">
                <Image
                  src="/illustrations/karya-cover-text.jpg"
                  alt="Ilustrasi pengerjaan tugas penulisan katalog produk UMKM di Karya."
                  fill
                  sizes="(min-width: 768px) 208px, (min-width: 640px) 192px, 100vw"
                  className="object-cover"
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 p-5">
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-primary">
                      Non-escrow
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Contoh tugas Karya
                    </span>
                  </div>
                  <p className="text-base font-semibold text-foreground sm:text-lg">
                    Rapikan Katalog Produk UMKM
                  </p>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Standarkan deskripsi produk dan kategori dalam dokumen teks
                    dengan kriteria terima yang jelas.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5 text-xs">
                  <span className="text-muted-foreground">
                    Pembayaran langsung dari mitra
                  </span>
                  <span className="tabular-nums-idr text-base font-bold text-foreground">
                    Rp 150.000
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <section
        aria-labelledby="dukungan-lanjutan"
        className="flex flex-col gap-8 border-t border-border pt-12 sm:pt-14"
      >
        <Reveal className="flex flex-col gap-3">
          <SectionLabel>Dukungan lanjutan</SectionLabel>
          <h2
            id="dukungan-lanjutan"
            className="max-w-2xl text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl"
          >
            Alat bantu lain yang bisa kamu pakai sesuai kebutuhan
          </h2>
        </Reveal>

        <div className="grid gap-8 md:grid-cols-2 md:gap-12">
          {SUPPORT_TOOLS.map((item, index) => {
            const Icon = item.icon;
            return (
              <Reveal
                key={item.title}
                delayMs={index * 90}
                className="flex flex-col justify-between gap-5 border-t border-border pt-6"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-secondary text-primary">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <p className="text-xs font-semibold text-warm-cta">
                      {item.index} / {item.label}
                    </p>
                  </div>
                  <h3 className="text-lg font-bold leading-snug tracking-tight text-foreground sm:text-xl">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
                <Link href={item.href} className={INLINE_LINK_CLASS}>
                  <span>{item.cta}</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      <footer
        id="batas-aman"
        aria-label="Batas peran Pulih"
        className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-border pt-6 text-xs text-muted-foreground"
      >
        <p className="font-medium text-foreground/80">
          Ruang pendamping mandiri non-klinis:
        </p>
        <ul className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          {BOUNDARY_NOTES.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </footer>
    </div>
  );
}
