import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { HelpCta } from "@/components/shared/help-cta";
import { SectionLabel } from "@/components/shared/section-label";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Fitur · Pulih",
  description:
    "Mengenal alat bantu pemulihan Pulih: Jeda, Nyala, Keuangan privat, Karya, Kenali Diri, serta batas peran non-klinis.",
};

const PREVIEW_ROWS = [
  { label: "Jeda", value: "Latihan napas terpandu" },
  { label: "Nyala", value: "Catatan hari ini terisi" },
  { label: "Keuangan", value: "Pencatatan manual" },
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

const SECONDARY_FEATURES = [
  {
    index: "04",
    label: "Karya",
    title: "Pekerjaan nyata berbasis keahlian",
    description:
      "Kerjakan tugas dari mitra terverifikasi sesuai kemampuanmu. Pembayaran dilakukan langsung oleh mitra tanpa saldo dompet atau potongan tersembunyi.",
    href: "/karya",
    cta: "Lihat ruang Karya",
  },
  {
    index: "05",
    label: "Kalkulator & refleksi",
    title: "Hitung dampak dana & refleksi kondisi diri",
    description:
      "Simulasi perhitungan dana yang bisa dialihkan dan refleksi diri anonim yang berjalan sepenuhnya di perangkatmu, tanpa jawaban dikirim ke server.",
    href: "/edukasi#kalkulator",
    cta: "Coba kalkulator",
  },
  {
    index: "06",
    label: "Ruang Cerita & laporan",
    title: "Berbagi cerita aman & kanal pelaporan resmi",
    description:
      "Ruang berbagi cerita yang dimoderasi ketat, dilengkapi tautan langsung ke AduanKonten.id, CekRekening.id, dan rujukan krisis resmi.",
    href: "/bantuan",
    cta: "Akses kanal aman",
  },
] as const;

const BOUNDARIES = [
  {
    title: "Bukan Layanan Medis",
    description:
      "Pulih adalah alat bantu pendampingan mandiri, bukan pengganti dokter, psikolog, diagnosis, maupun terapi klinis.",
  },
  {
    title: "Bukan Dompet Digital atau Escrow",
    description:
      "Pulih tidak menyimpan dana, tidak menerima deposit, dan tidak memungut biaya pendaftaran kerja. Pembayaran terjadi langsung antara mitra dan pekerja.",
  },
  {
    title: "Bukan Alat Pengawasan",
    description:
      "Tidak ada pelacakan aktivitas pihak ketiga, tidak ada pemblokiran paksa, dan tidak ada hukuman bila terjadi kekambuhan.",
  },
] as const;

const CARD_LINK_CLASS =
  "inline-flex min-h-11 items-center text-sm font-medium text-primary underline decoration-primary/30 decoration-1 underline-offset-4 transition-colors hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

const CATALOG_LABEL_CLASS =
  "text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground";

function NyalaWeekPreview() {
  return (
    <div className="rounded-lg bg-muted/60 p-4">
      <ul className="grid grid-cols-7 gap-1">
        {NYALA_DAYS.map((item) => (
          <li key={item.date} className="flex flex-col items-center gap-2">
            <span
              className={cn(
                "text-[0.6875rem] font-medium",
                item.state === "today" ? "text-warm-cta" : "text-muted-foreground",
              )}
            >
              {item.day} {item.date}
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
      <section className="grid items-start gap-12 lg:grid-cols-12">
        <div className="flex flex-col gap-8 lg:col-span-7">
          <div className="flex flex-col gap-5">
            <SectionLabel>Fitur &amp; alat pemulihan</SectionLabel>
            <h1 className="text-[2.5rem] font-bold leading-[1.05] tracking-[-0.02em] text-foreground sm:text-[3.5rem]">
              Ruang kerja tenang untuk menata ulang kendali diri.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Dirancang tanpa tekanan dan tanpa hukuman saat hari terasa berat.
              Fokus pada tiga hal: meredakan dorongan, merapikan catatan dana,
              dan kembali produktif.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button asChild className="min-h-11 px-6">
              <a href="#ekosistem">Jelajahi ekosistem</a>
            </Button>
            <Button asChild variant="outline" className="min-h-11 px-6">
              <a href="#batas-aman">Baca batas aman</a>
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-3 lg:col-span-5">
          <div className="rounded-xl border border-border bg-muted/40 p-6">
            <p className="text-sm font-medium text-foreground">
              Pratinjau langkah harian
            </p>
            <ul className="mt-4 flex flex-col border-t border-border">
              {PREVIEW_ROWS.map((row) => (
                <li
                  key={row.label}
                  className="flex items-center justify-between gap-4 border-b border-border py-3"
                >
                  <span className="text-sm font-medium text-foreground">
                    {row.label}
                  </span>
                  <span className="text-sm text-muted-foreground">{row.value}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-sm text-muted-foreground">
            Contoh isi catatan, bukan data nyata. Catatan pribadi tersimpan di
            akunmu, bukan di halaman ini.
          </p>
        </div>
      </section>

      <section
        aria-labelledby="jeda"
        className="grid items-center gap-10 rounded-xl bg-primary p-6 text-primary-foreground [--ring:var(--primary-foreground)] sm:p-10 lg:grid-cols-12"
      >
        <div className="flex flex-col gap-5 lg:col-span-6">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-primary-foreground/60">
            01 / Saat dorongan muncul
          </p>
          <h2
            id="jeda"
            className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl"
          >
            Jeda
          </h2>
          <p className="max-w-md text-sm leading-relaxed text-primary-foreground/85 sm:text-base">
            Panduan napas dan pengalihan fokus untuk memberi jarak antara
            dorongan dan keputusan. Bisa dipakai tanpa login, bahkan saat terasa
            sulit.
          </p>
          <div>
            <HelpCta label="Coba Jeda" className="min-h-11 px-5" />
          </div>
        </div>

        <div className="flex flex-col gap-4 rounded-lg border border-primary-foreground/20 p-6 lg:col-span-6">
          <div className="flex items-center justify-between gap-3 text-xs text-primary-foreground/70">
            <span>Panduan langkah kecil</span>
            <span>Sesi 1 dari 3</span>
          </div>

          <div className="relative flex items-center justify-center py-4">
            <span
              aria-hidden="true"
              className="breath-ring absolute size-24 rounded-full border border-primary-foreground/35"
            />
            <span
              aria-hidden="true"
              className="flex size-14 items-center justify-center rounded-full bg-primary-foreground/10"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-primary-foreground/80">
                <rect x="7" y="5" width="3.5" height="14" rx="1.5" />
                <rect x="13.5" y="5" width="3.5" height="14" rx="1.5" />
              </svg>
            </span>
          </div>

          <div className="flex flex-col items-center gap-1.5 text-center">
            <p className="text-base font-medium">Tarik napas, lalu hembuskan perlahan.</p>
            <p className="max-w-xs text-sm text-primary-foreground/70">
              Ikuti ritme yang nyaman. Tidak ada skor atau timer yang memaksa.
            </p>
          </div>
        </div>
      </section>

      <section
        id="ekosistem"
        aria-label="Alat inti"
        className="grid gap-6 md:grid-cols-2"
      >
        <div className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6 sm:p-8">
          <div className="flex flex-col gap-3">
            <p className={CATALOG_LABEL_CLASS}>02 / Nyala · Catatan harian</p>
            <h2 className="text-2xl font-bold leading-tight tracking-tight text-foreground">
              Catat kondisi harian tanpa takut mengulang dari nol
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Tulis suasana hati dan pemicu secara jujur. Hari yang berat tidak
              akan menghapus catatan kemajuanmu sebelumnya.
            </p>
          </div>

          <NyalaWeekPreview />

          <Link href="/check-in" className={CARD_LINK_CLASS}>
            Lihat Nyala
            <span aria-hidden="true" className="ml-1.5">
              →
            </span>
          </Link>
        </div>

        <div
          id="keuangan"
          className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6 sm:p-8"
        >
          <div className="flex flex-col gap-3">
            <p className={CATALOG_LABEL_CLASS}>03 / Keuangan privat</p>
            <h2 className="text-2xl font-bold leading-tight tracking-tight text-foreground">
              Catat keluar-masuk dana secara mandiri
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Pisahkan cicilan pokok utang dari bunga dan pantau dana darurat.
              Semua dicatat manual per akun tanpa menghubungkan rekening bank.
            </p>
          </div>

          <div className="rounded-lg bg-muted/60 p-4">
            <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>Ringkasan bulan ini</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-primary/50" />
                Contoh · Catatan manual
              </span>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-0.5 rounded-md bg-card p-3">
                <dt className="text-xs text-muted-foreground">Sisa pokok utang</dt>
                <dd className="tabular-nums-idr whitespace-nowrap text-sm font-semibold text-foreground sm:text-base">
                  Rp 4.250.000
                </dd>
                <dd className="text-[0.6875rem] text-muted-foreground">
                  Bunga dicatat terpisah
                </dd>
              </div>
              <div className="flex flex-col gap-0.5 rounded-md bg-card p-3">
                <dt className="text-xs text-muted-foreground">Dana darurat</dt>
                <dd className="tabular-nums-idr whitespace-nowrap text-sm font-semibold text-foreground sm:text-base">
                  Rp 1.350.000
                </dd>
                <dd className="text-[0.6875rem] text-muted-foreground">
                  45% dari target
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-[0.6875rem] text-muted-foreground">
              Angka contoh untuk ilustrasi, bukan data akunmu.
            </p>
          </div>

          <Link href="/keuangan" className={CARD_LINK_CLASS}>
            Lihat Keuangan
            <span aria-hidden="true" className="ml-1.5">
              →
            </span>
          </Link>
        </div>
      </section>

      <section aria-labelledby="dukungan-lanjutan" className="flex flex-col gap-8">
        <div className="flex flex-col gap-3 border-t border-border pt-10">
          <SectionLabel>Dukungan lanjutan</SectionLabel>
          <h2
            id="dukungan-lanjutan"
            className="max-w-2xl text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl"
          >
            Alat bantu lain yang bisa kamu pakai sesuai kebutuhan
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {SECONDARY_FEATURES.map((item) => (
            <div
              key={item.title}
              className="flex flex-col justify-between gap-6 rounded-xl border border-border bg-card p-6"
            >
              <div className="flex flex-col gap-3">
                <p className={CATALOG_LABEL_CLASS}>
                  {item.index} / {item.label}
                </p>
                <h3 className="text-lg font-bold leading-snug tracking-tight text-foreground">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
              <Link href={item.href} className={CARD_LINK_CLASS}>
                {item.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section
        id="batas-aman"
        aria-labelledby="batas-peran"
        className="flex flex-col gap-10 border-t border-border pt-10"
      >
        <div className="flex flex-col gap-3">
          <SectionLabel>Batas peran Pulih</SectionLabel>
          <h2
            id="batas-peran"
            className="max-w-2xl text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl"
          >
            Apa yang secara sadar tidak kami lakukan
          </h2>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Agar kamu tahu pasti sejauh mana Pulih mendampingi, dan kapan harus
            menghubungi profesional.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-3 md:gap-10">
          {BOUNDARIES.map((item) => (
            <div key={item.title} className="flex flex-col gap-2 border-t border-border pt-6">
              <h3 className="text-base font-semibold text-foreground">
                {item.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
