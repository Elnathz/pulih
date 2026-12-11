"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { calculateLoss, MAX_FREQUENCY } from "@/features/education/calculator";
import { formatIdr } from "@/lib/format";
import { cn } from "@/lib/utils";

interface PillarCard {
  title: string;
  subtitle: string;
  badge: string;
  description: string;
}

interface PillarDetail {
  id: string;
  title: string;
  shortDesc: string;
  description: string;
  panelTitle: string;
  primary: PillarCard;
  secondary: PillarCard;
  guarantees: readonly string[];
  href: string;
  cta: string;
}

const PILLARS: readonly PillarDetail[] = [
  {
    id: "awareness",
    title: "Kesadaran dan Edukasi",
    shortDesc:
      "Artikel terkurasi rujukan resmi, kalkulator dampak lokal, dan refleksi anonim tanpa diagnosis.",
    panelTitle: "Kesadaran dan Edukasi: Kenali Judol & Kenali Diri",
    description:
      "Pahami mekanisme dorongan lewat bacaan faktual, hitung ulang dana yang bisa dialihkan secara lokal, dan jalani refleksi anonim di perangkatmu.",
    primary: {
      title: "Kenali Judol",
      subtitle: "Artikel & kalkulator dampak",
      badge: "Terbuka",
      description: "Artikel terkurasi dan kalkulator pengeluaran tanpa login.",
    },
    secondary: {
      title: "Kenali Diri",
      subtitle: "Refleksi anonim di perangkat",
      badge: "Anonim",
      description: "Jawaban tamu hanya di memori browser, tanpa dikirim ke server.",
    },
    guarantees: [
      "Tanpa skor klinis atau diagnosis medis",
      "Tanpa pelacak pihak ketiga pada jawaban tamu",
      "Rujukan resmi selalu tersedia di setiap langkah",
    ],
    href: "/skrining",
    cta: "Mulai refleksi anonim",
  },
  {
    id: "behavioral",
    title: "Pemulihan Perilaku",
    shortDesc:
      "Panduan Jeda tanpa timer paksa serta check-in harian Nyala tanpa hukuman saat kekambuhan.",
    panelTitle: "Pemulihan Perilaku: Jeda & Nyala",
    description:
      "Kelola dorongan sesaat dengan panduan Jeda yang bisa dibuka tanpa login, lalu catat rutinitas harianmu di Nyala secara jujur.",
    primary: {
      title: "Panduan Jeda",
      subtitle: "Latihan napas & pengalihan impuls",
      badge: "Siap luring",
      description: "Dapat diakses langsung saat dorongan muncul, dengan fallback luring.",
    },
    secondary: {
      title: "Check-in Nyala",
      subtitle: "Catatan harian tanpa hukuman",
      badge: "Fleksibel",
      description: "Kekambuhan dicatat apa adanya, tanpa menghapus pencapaian sebelumnya.",
    },
    guarantees: [
      "Tanpa hukuman reset pencapaian saat relaps",
      "Fallback statis tetap bekerja saat layanan API luring",
      "Tanpa hitung mundur wajib yang memaksa",
    ],
    href: "/jeda",
    cta: "Coba panduan Jeda",
  },
  {
    id: "economic",
    title: "Pemulihan Ekonomi",
    shortDesc:
      "Peluang kerja sah di Karya dan buku catatan keuangan manual privat per akun.",
    panelTitle: "Pemulihan Ekonomi: Keuangan & Karya",
    description:
      "Catat pemasukan, pengeluaran, serta pokok utang secara terpisah dan jelajahi pekerjaan sah berbasis keahlian dari mitra terverifikasi.",
    primary: {
      title: "Keuangan Manual",
      subtitle: "Pencatatan pemasukan & pokok utang",
      badge: "Privat",
      description: "Tanpa menghubungkan rekening bank dan tanpa auto-transfer.",
    },
    secondary: {
      title: "Karya Terverifikasi",
      subtitle: "Kerja sah berbasis keahlian",
      badge: "Non-escrow",
      description: "Tanpa deposit atau biaya daftar. Kelayakan dinilai dari kemampuan kerja.",
    },
    guarantees: [
      "Bukan dompet digital maupun rekening escrow",
      "Kelayakan kerja tidak bergantung pada angka streak",
      "Nominal Rupiah dicatat presisi tanpa pembulatan",
    ],
    href: "/fitur#keuangan",
    cta: "Lihat alur Keuangan & Karya",
  },
  {
    id: "social",
    title: "Dukungan Sosial Termoderasi",
    shortDesc:
      "Ruang Cerita teks dengan pra-moderasi ketat tanpa tautan promosi atau kontak pribadi.",
    panelTitle: "Dukungan Sosial: Ruang Cerita",
    description:
      "Berbagi pengalaman pemulihan dengan sesama anggota secara anonim menggunakan username, dijaga oleh filter teks dan moderasi manusia.",
    primary: {
      title: "Pra-moderasi Ketat",
      subtitle: "Kiriman ditinjau sebelum tampil",
      badge: "Terjaga",
      description: "Kiriman ditinjau sebelum tampil publik untuk menahan tautan judi.",
    },
    secondary: {
      title: "Tanpa DM Bebas",
      subtitle: "Tanpa kontak pribadi",
      badge: "Privat",
      description: "Mencegah ajakan pribadi, pinjaman ilegal, atau promosi terselubung.",
    },
    guarantees: [
      "Filter otomatis menahan URL dan nomor kontak eksternal",
      "Dilengkapi fitur laporkan konten dan blokir pengguna",
      "Opsi nonaktif tulis sementara bila moderator tidak tersedia",
    ],
    href: "/fitur",
    cta: "Pelajari fitur dukungan",
  },
  {
    id: "protection",
    title: "Perlindungan Digital",
    shortDesc:
      "Pelaporan situs dan rekening lewat kanal resmi tanpa menampilkan tautan judi aktif.",
    panelTitle: "Perlindungan Digital: Lapor & Rekening",
    description:
      "Akses cepat ke kanal resmi pemerintah Indonesia untuk melaporkan konten perjudian daring, mengecek rekening terindikasi ilegal, dan rujukan krisis.",
    primary: {
      title: "AduanKonten & CekRekening",
      subtitle: "Pelaporan situs dan rekening",
      badge: "Resmi",
      description: "Tautan langsung ke portal resmi pelaporan situs dan rekening.",
    },
    secondary: {
      title: "Healing119 & OJK",
      subtitle: "Rujukan informasi resmi",
      badge: "Terbuka",
      description: "Rujukan layanan informasi kesehatan jiwa Kemenkes RI dan literasi OJK.",
    },
    guarantees: [
      "Tidak menampilkan daftar atau tautan situs judi aktif",
      "Seluruh tautan eksternal resmi dibuka aman di tab baru",
      "Akses terbuka penuh tanpa login",
    ],
    href: "/bantuan",
    cta: "Buka Bantuan Resmi",
  },
] as const;

const GOAL_LABELS = [
  "Dana darurat keluarga",
  "Pelunasan pokok utang",
  "Biaya sekolah",
] as const;

export function LandingInteractiveCalculator() {
  const [perSession, setPerSession] = React.useState(50000);
  const [sessionsPerMonth, setSessionsPerMonth] = React.useState(15);

  const estimate = calculateLoss({
    amountIdr: String(perSession),
    frequency: String(sessionsPerMonth),
  });

  const monthlyIdr = estimate.ok ? estimate.monthlyIdr : BigInt(0);
  const yearlyIdr = estimate.ok ? estimate.yearlyIdr : BigInt(0);

  return (
    <div className="grid items-center gap-10 rounded-lg bg-primary p-6 text-primary-foreground [--ring:var(--primary-foreground)] sm:p-10 lg:grid-cols-12">
      <div className="flex flex-col gap-8 lg:col-span-6">
        <div className="flex flex-col gap-3">
          <h2 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
            Hitung dana yang bisa kamu selamatkan tiap bulan.
          </h2>
          <p className="max-w-md text-sm leading-relaxed text-primary-foreground/80 sm:text-base">
            Geser estimasi di bawah ini. Semua hitungan berjalan lokal di
            perangkatmu dan tidak dikirim ke mana pun.
          </p>
        </div>

        <div className="flex flex-col gap-6">
          <label className="flex flex-col gap-2 text-sm">
            <span className="flex items-center justify-between gap-4 font-medium">
              <span>Nominal rata-rata per sesi</span>
              <span className="tabular-nums-idr font-semibold">
                {formatIdr(BigInt(perSession))}
              </span>
            </span>
            <input
              type="range"
              min={10000}
              max={500000}
              step={10000}
              value={perSession}
              onChange={(event) => setPerSession(Number(event.target.value))}
              className="h-2 w-full cursor-pointer accent-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              aria-label="Nominal rata-rata per sesi"
            />
          </label>

          <label className="flex flex-col gap-2 text-sm">
            <span className="flex items-center justify-between gap-4 font-medium">
              <span>Frekuensi per bulan</span>
              <span className="tabular-nums-idr font-semibold">
                {sessionsPerMonth} sesi
              </span>
            </span>
            <input
              type="range"
              min={1}
              max={MAX_FREQUENCY}
              step={1}
              value={sessionsPerMonth}
              onChange={(event) => setSessionsPerMonth(Number(event.target.value))}
              className="h-2 w-full cursor-pointer accent-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              aria-label="Frekuensi per bulan"
            />
          </label>
        </div>
      </div>

      <div className="flex flex-col gap-6 rounded-md border border-primary-foreground/20 p-6 sm:p-8 lg:col-span-6">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-primary-foreground/70">
            Estimasi dana yang dapat dialihkan
          </span>
          <p className="tabular-nums-idr text-4xl font-bold tracking-tight sm:text-5xl">
            {formatIdr(monthlyIdr)}
            <span className="ml-2 text-sm font-normal text-primary-foreground/70">
              per bulan
            </span>
          </p>
          <p className="tabular-nums-idr text-sm text-primary-foreground/70">
            Atau sekitar {formatIdr(yearlyIdr)} dalam setahun untuk:
          </p>
        </div>

        <ul className="flex flex-col border-t border-primary-foreground/15">
          {GOAL_LABELS.map((goal) => (
            <li
              key={goal}
              className="border-b border-primary-foreground/15 py-2.5 text-sm text-primary-foreground/85"
            >
              {goal}
            </li>
          ))}
        </ul>

        <Button
          asChild
          className="min-h-11 rounded-sm bg-primary-foreground text-primary hover:bg-primary-foreground/90"
        >
          <Link href="/edukasi#kalkulator">
            Buka kalkulator lengkap di Edukasi
          </Link>
        </Button>
      </div>
    </div>
  );
}

function PillarPreviewCard({ card }: { card: PillarCard }) {
  return (
    <div className="flex flex-col gap-1.5 border-t border-border pt-4">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">{card.title}</p>
        <span className="text-xs font-semibold text-primary">{card.badge}</span>
      </div>
      <p className="text-sm font-semibold text-foreground">{card.subtitle}</p>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {card.description}
      </p>
    </div>
  );
}

export function LandingPillarsExplorer() {
  const [selectedId, setSelectedId] = React.useState<string>(PILLARS[1].id);
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const activePillar =
    PILLARS.find((pillar) => pillar.id === selectedId) ?? PILLARS[1];

  // Arrow/Home/End navigation per the WAI-ARIA tabs pattern: move focus and
  // activate the newly focused tab (TDD 7 accessibility).
  function handleKeyDown(event: React.KeyboardEvent, index: number) {
    const keys = ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Home", "End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();

    let nextIndex = index;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      nextIndex = (index + 1) % PILLARS.length;
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      nextIndex = (index - 1 + PILLARS.length) % PILLARS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = PILLARS.length - 1;
    }

    setSelectedId(PILLARS[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <div className="grid items-stretch gap-6 lg:grid-cols-12">
      <div
        role="tablist"
        aria-label="Lima pilar pemulihan Pulih"
        aria-orientation="vertical"
        className="flex flex-col gap-1 self-start lg:col-span-5"
      >
        {PILLARS.map((pillar, index) => {
          const selected = pillar.id === activePillar.id;
          return (
            <button
              key={pillar.id}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              id={`pilar-tab-${pillar.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`pilar-panel-${pillar.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setSelectedId(pillar.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                "relative flex flex-col gap-1.5 rounded-lg border px-5 py-4 text-left transition-[background-color,border-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                selected
                  ? "border-primary/30 bg-card before:absolute before:inset-y-3 before:left-0 before:w-0.5 before:rounded-full before:bg-primary"
                  : "border-transparent hover:bg-card/70",
              )}
            >
              <span
                className={cn(
                  "text-sm font-semibold",
                  selected ? "text-foreground" : "text-foreground/80",
                )}
              >
                {pillar.title}
              </span>
              <span className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                {pillar.shortDesc}
              </span>
            </button>
          );
        })}
      </div>

      <div
        key={activePillar.id}
        role="tabpanel"
        id={`pilar-panel-${activePillar.id}`}
        aria-labelledby={`pilar-tab-${activePillar.id}`}
        tabIndex={0}
        className="panel-enter flex flex-col justify-between gap-6 rounded-lg border border-border bg-card p-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-8 lg:col-span-7"
      >
        <div className="flex flex-col gap-3">
          <h3 className="font-display text-xl font-bold tracking-tight text-foreground">
            {activePillar.panelTitle}
          </h3>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {activePillar.description}
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <PillarPreviewCard card={activePillar.primary} />
          <PillarPreviewCard card={activePillar.secondary} />
        </div>

        <ul className="grid gap-x-6 gap-y-2.5 border-t border-border pt-6 sm:grid-cols-2">
          {activePillar.guarantees.map((item) => (
            <li key={item} className="flex items-start gap-2 text-sm text-foreground">
              <Check
                className="mt-0.5 size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <Button asChild variant="outline" className="group min-h-11 w-fit px-5">
          <Link href={activePillar.href}>
            <span>{activePillar.cta}</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </Button>
      </div>
    </div>
  );
}