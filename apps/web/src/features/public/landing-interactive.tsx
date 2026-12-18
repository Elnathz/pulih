"use client";

import * as React from "react";
import Link from "next/link";
import {
  BookOpen,
  Briefcase,
  Check,
  ChevronRight,
  Clock,
  ExternalLink,
  Flame,
  Lock,
  MessageSquare,
  Plus,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { VantaFogCanvas } from "@/components/shared/vanta-fog-canvas";
import { Button } from "@/components/ui/button";
import { calculateLoss, MAX_FREQUENCY } from "@/features/education/calculator";
import { formatIdr } from "@/lib/format";
import { cn } from "@/lib/utils";

interface PillarCard {
  title: string;
  tag: string;
  description: string;
}

interface PillarDetail {
  id: "awareness" | "behavioral" | "economic" | "social" | "protection";
  step: string;
  tabLabel: string;
  mobileLabel: string;
  title: string;
  icon: LucideIcon;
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
    step: "01",
    tabLabel: "Kesadaran",
    mobileLabel: "Sadar",
    title: "Kesadaran dan Edukasi",
    icon: BookOpen,
    panelTitle: "Kesadaran dan Edukasi: Kenali Judol & Kenali Diri",
    description:
      "Pahami pola dorongan lewat bacaan faktual, hitung ulang dana yang bisa dialihkan secara lokal, dan jalani refleksi anonim di perangkatmu.",
    primary: {
      title: "Kenali Judol",
      tag: "Terbuka tanpa login",
      description: "Bacaan singkat tentang pola candu, pemulihan harian, dan penataan keuangan.",
    },
    secondary: {
      title: "Kenali Diri",
      tag: "Refleksi anonim",
      description: "Jawaban tamu hanya di memori browser, tidak dikirim ke server.",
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
    step: "02",
    tabLabel: "Perilaku",
    mobileLabel: "Perilaku",
    title: "Pemulihan Perilaku",
    icon: Flame,
    panelTitle: "Pemulihan Perilaku: Jeda & Nyala",
    description:
      "Redakan dorongan sesaat lewat panduan Jeda tanpa login, lalu catat rutinitas harianmu di Nyala apa adanya.",
    primary: {
      title: "Panduan Jeda",
      tag: "Siap saat luring",
      description: "Latihan napas dan pengalihan fokus yang bisa dibuka langsung saat dorongan muncul.",
    },
    secondary: {
      title: "Check-in Nyala",
      tag: "Tanpa hukuman reset",
      description: "Catat kondisi harian apa adanya. Kekambuhan tidak menghapus pencapaian sebelumnya.",
    },
    guarantees: [
      "Tanpa hukuman reset pencapaian saat relaps",
      "Panduan tetap dapat dibuka meski koneksi sedang terputus",
      "Tanpa hitung mundur wajib yang memaksa",
    ],
    href: "/jeda",
    cta: "Coba panduan Jeda",
  },
  {
    id: "economic",
    step: "03",
    tabLabel: "Ekonomi",
    mobileLabel: "Ekonomi",
    title: "Pemulihan Ekonomi",
    icon: Briefcase,
    panelTitle: "Pemulihan Ekonomi: Keuangan & Karya",
    description:
      "Catat pemasukan, pengeluaran, serta pokok utang secara terpisah dan telusuri pekerjaan sah berbasis keahlian dari mitra terverifikasi.",
    primary: {
      title: "Keuangan Manual",
      tag: "Catatan privat",
      description: "Catat pemasukan, pengeluaran, dan pokok utang tanpa menghubungkan rekening bank.",
    },
    secondary: {
      title: "Karya Terverifikasi",
      tag: "Non-escrow",
      description: "Kerja sah tanpa deposit atau biaya daftar. Kelayakan dinilai dari kemampuan kerja.",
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
    step: "04",
    tabLabel: "Dukungan Sosial",
    mobileLabel: "Sosial",
    title: "Dukungan Sosial Termoderasi",
    icon: MessageSquare,
    panelTitle: "Dukungan Sosial: Ruang Cerita",
    description:
      "Berbagi pengalaman pemulihan dengan sesama anggota memakai username, dijaga filter teks dan moderasi manusia.",
    primary: {
      title: "Pra-moderasi Ketat",
      tag: "Ditinjau sebelum tayang",
      description: "Setiap kiriman diperiksa moderator terlebih dulu untuk menahan tautan promosi judi.",
    },
    secondary: {
      title: "Tanpa DM Bebas",
      tag: "Tanpa kontak pribadi",
      description: "Mencegah ajakan pribadi, pinjaman ilegal, atau promosi terselubung antaranggota.",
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
    step: "05",
    tabLabel: "Perlindungan",
    mobileLabel: "Lapor",
    title: "Perlindungan Digital",
    icon: ShieldCheck,
    panelTitle: "Perlindungan Digital: Lapor & Rekening",
    description:
      "Akses langsung ke kanal resmi pemerintah Indonesia untuk melaporkan konten perjudian daring, mengecek rekening terindikasi ilegal, dan rujukan krisis.",
    primary: {
      title: "AduanKonten & CekRekening",
      tag: "Portal pemerintah",
      description: "Tautan langsung ke kanal resmi pelaporan situs promosi judi dan cek rekening ilegal.",
    },
    secondary: {
      title: "Healing119 & OJK",
      tag: "Rujukan resmi",
      description: "Rujukan layanan informasi kesehatan jiwa Kemenkes RI dan literasi keuangan OJK.",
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

const AMOUNT_PRESETS = [
  { value: 25000, label: "Rp 25 rb" },
  { value: 50000, label: "Rp 50 rb" },
  { value: 100000, label: "Rp 100 rb" },
  { value: 250000, label: "Rp 250 rb" },
] as const;

const MIN_AMOUNT = 10000;
const MAX_AMOUNT = 500000;

function useAnimatedNumber(target: number): number {
  const [display, setDisplay] = React.useState(target);
  const currentRef = React.useRef(target);

  React.useEffect(() => {
    if (currentRef.current === target || typeof window === "undefined") return;
    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const from = currentRef.current;
    const delta = target - from;
    const durationMs = reducedMotion ? 0 : 220;
    const start = performance.now();
    let rafId = 0;

    function step(now: number) {
      const p = durationMs === 0 ? 1 : Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = Math.round(from + delta * eased);
      currentRef.current = next;
      setDisplay(next);
      if (p < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    }

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [target]);

  return display;
}

export function LandingInteractiveCalculator() {
  const [perSession, setPerSession] = React.useState(50000);
  const [sessionsPerMonth, setSessionsPerMonth] = React.useState(15);

  const estimate = calculateLoss({
    amountIdr: String(perSession),
    frequency: String(sessionsPerMonth),
  });

  const monthlyTarget = estimate.ok ? Number(estimate.monthlyIdr) : 0;
  const halfYearlyTarget = monthlyTarget * 6;
  const yearlyTarget = estimate.ok ? Number(estimate.yearlyIdr) : 0;
  const animatedMonthly = useAnimatedNumber(monthlyTarget);
  const animatedHalfYearly = useAnimatedNumber(halfYearlyTarget);
  const animatedYearly = useAnimatedNumber(yearlyTarget);
  const monthlyIdr = BigInt(animatedMonthly);
  const halfYearlyIdr = BigInt(animatedHalfYearly);
  const yearlyIdr = BigInt(animatedYearly);

  const amountProgress = `${Math.round(
    ((perSession - MIN_AMOUNT) / (MAX_AMOUNT - MIN_AMOUNT)) * 100,
  )}%`;
  const freqProgress = `${Math.round(
    ((sessionsPerMonth - 1) / (MAX_FREQUENCY - 1)) * 100,
  )}%`;

  return (
    <div className="relative grid items-center gap-6 overflow-hidden rounded-2xl bg-primary p-5 text-primary-foreground shadow-[var(--card-elevated-shadow)] ring-1 ring-primary-foreground/10 [--ring:var(--primary-foreground)] sm:gap-8 sm:p-8 lg:grid-cols-12 lg:gap-10 lg:p-10">
      <VantaFogCanvas intensity={0.82} />
      <div className="relative flex flex-col gap-7 lg:col-span-6">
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
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-4 text-sm font-medium">
              <label htmlFor="landing-calc-amount">Nominal rata-rata per sesi</label>
              <span className="tabular-nums-idr rounded-lg bg-primary-foreground/14 px-2.5 py-1 text-sm font-semibold text-primary-foreground">
                {formatIdr(BigInt(perSession))}
              </span>
            </div>
            <input
              id="landing-calc-amount"
              type="range"
              min={MIN_AMOUNT}
              max={MAX_AMOUNT}
              step={5000}
              value={perSession}
              onChange={(event) => setPerSession(Number(event.target.value))}
              style={{ "--range-progress": amountProgress } as React.CSSProperties}
              className="pulih-range rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              aria-label="Nominal rata-rata per sesi"
            />
            <div className="flex items-center justify-between text-[11px] tabular-nums-idr text-primary-foreground/65">
              <span>Rp 10 rb</span>
              <span>Rp 500 rb</span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-0.5 sm:flex sm:flex-wrap sm:gap-1.5" role="group" aria-label="Pilih nominal cepat">
              {AMOUNT_PRESETS.map((preset) => {
                const active = perSession === preset.value;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPerSession(preset.value)}
                    className={cn(
                      "min-h-11 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-9",
                      active
                        ? "border-primary-foreground bg-primary-foreground text-primary"
                        : "border-primary-foreground/25 bg-primary-foreground/8 text-primary-foreground/85 hover:bg-primary-foreground/15",
                    )}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-4 text-sm font-medium">
              <label htmlFor="landing-calc-freq">Frekuensi per bulan</label>
              <span className="tabular-nums-idr rounded-lg bg-primary-foreground/14 px-2.5 py-1 text-sm font-semibold text-primary-foreground">
                {sessionsPerMonth} sesi
              </span>
            </div>
            <input
              id="landing-calc-freq"
              type="range"
              min={1}
              max={MAX_FREQUENCY}
              step={1}
              value={sessionsPerMonth}
              onChange={(event) => setSessionsPerMonth(Number(event.target.value))}
              style={{ "--range-progress": freqProgress } as React.CSSProperties}
              className="pulih-range rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              aria-label="Frekuensi per bulan"
            />
            <div className="flex items-center justify-between text-[11px] tabular-nums-idr text-primary-foreground/65">
              <span>1 sesi</span>
              <span>{MAX_FREQUENCY} sesi / bulan</span>
            </div>
          </div>
        </div>
      </div>

      <div className="relative flex flex-col gap-5 rounded-xl border border-primary-foreground/20 bg-primary-foreground/10 p-5 sm:p-7 lg:col-span-6">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-primary-foreground/75">
            Estimasi dana yang dapat dialihkan
          </span>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <p className="tabular-nums-idr text-2xl font-bold tracking-tight text-primary-foreground sm:text-4xl xl:text-[2.75rem]">
              {formatIdr(monthlyIdr)}
            </p>
            <span className="text-sm font-medium text-primary-foreground/75">
              / bulan
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 border-t border-primary-foreground/15 pt-4 sm:gap-3">
          <div className="flex min-w-0 flex-col gap-1 rounded-lg bg-primary-foreground/10 px-3 py-2.5 sm:px-3.5 sm:py-3">
            <span className="text-[11px] text-primary-foreground/75 sm:text-xs">
              Proyeksi 6 bulan
            </span>
            <p className="tabular-nums-idr text-sm font-bold text-primary-foreground sm:text-lg">
              {formatIdr(halfYearlyIdr)}
            </p>
          </div>
          <div className="flex min-w-0 flex-col gap-1 rounded-lg bg-primary-foreground/10 px-3 py-2.5 sm:px-3.5 sm:py-3">
            <span className="text-[11px] text-primary-foreground/75 sm:text-xs">
              Proyeksi 1 tahun
            </span>
            <p className="tabular-nums-idr text-sm font-bold text-primary-foreground sm:text-lg">
              {formatIdr(yearlyIdr)}
            </p>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-primary-foreground/80">
          Dana ini bisa dialihkan untuk dana darurat keluarga, pelunasan pokok
          utang, atau kebutuhan pendidikan.
        </p>

        <Button
          asChild
          className="min-h-11 rounded-xl bg-primary-foreground font-semibold text-primary hover:bg-primary-foreground/90"
        >
          <Link
            href="/kalkulator"
            className="inline-flex items-center justify-center gap-2"
          >
            <span>Buka kalkulator lengkap</span>
            <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  );
}

function PillarLivePreview({ pillarId }: { pillarId: PillarDetail["id"] }) {
  if (pillarId === "awareness") {
    return (
      <div
        aria-hidden="true"
        className="flex flex-col gap-3 rounded-xl border border-border/80 bg-muted/45 p-4 sm:p-5"
      >
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
            <Lock className="size-3.5" />
            Refleksi lokal di perangkat
          </span>
          <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-primary">
            Tanpa simpan server
          </span>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          <div className="rounded-lg border border-border/80 bg-card p-3">
            <p className="text-[11px] font-medium text-warm-cta">Kenali Judol</p>
            <p className="mt-0.5 text-xs font-semibold text-foreground">
              Pola dorongan & cara menata cicilan
            </p>
          </div>
          <div className="rounded-lg border border-border/80 bg-card p-3">
            <p className="text-[11px] font-medium text-warm-cta">Kenali Diri</p>
            <p className="mt-0.5 text-xs font-semibold text-foreground">
              Ringkasan refleksi non-klinis + rujukan
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (pillarId === "behavioral") {
    return (
      <div
        aria-hidden="true"
        className="grid gap-3 rounded-xl border border-border/80 bg-muted/45 p-4 sm:grid-cols-2 sm:p-5"
      >
        <div className="flex flex-col justify-between gap-2 rounded-lg border border-primary/20 bg-primary p-3.5 text-primary-foreground">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-primary-foreground/80">
              <Clock className="size-3.5" />
              Jeda Sejenak
            </span>
            <span className="rounded-full bg-primary-foreground/15 px-2 py-0.5 text-[10px] font-medium">
              Siap luring
            </span>
          </div>
          <p className="text-xs font-semibold leading-snug">
            Tarik napas 4 hitungan, tahan, lalu alihkan fokus
          </p>
        </div>

        <div className="flex flex-col justify-between gap-2 rounded-lg border border-border/80 bg-card p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-primary">
              Check-in Nyala
            </span>
            <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-primary">
              Tanpa reset
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {["Sen", "Sel", "Rab", "Kam", "Jum"].map((day, idx) => (
              <span
                key={day}
                className={cn(
                  "flex h-7 flex-1 items-center justify-center rounded-md text-[10px] font-semibold",
                  idx === 3
                    ? "border border-dashed border-border bg-muted text-muted-foreground"
                    : "bg-secondary text-primary",
                )}
              >
                {day}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (pillarId === "economic") {
    return (
      <div
        aria-hidden="true"
        className="grid gap-3 rounded-xl border border-border/80 bg-muted/45 p-4 sm:grid-cols-2 sm:p-5"
      >
        <div className="flex flex-col gap-2 rounded-lg border border-border/80 bg-card p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-primary">
              Catatan Keuangan
            </span>
            <span className="text-[10px] font-medium text-muted-foreground">
              Manual & privat
            </span>
          </div>
          <div className="flex flex-col gap-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Pokok utang</span>
              <span className="font-semibold text-foreground">Tercatat terpisah</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Rekening bank</span>
              <span className="font-semibold text-primary">Tidak terhubung</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 rounded-lg border border-border/80 bg-card p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-warm-cta">
              Karya Terverifikasi
            </span>
            <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-primary">
              Non-escrow
            </span>
          </div>
          <p className="text-xs font-semibold text-foreground">
            Tugas berbasis keahlian dari mitra terverifikasi
          </p>
          <p className="text-[11px] text-muted-foreground">
            Tanpa biaya daftar dan tanpa syarat angka streak
          </p>
        </div>
      </div>
    );
  }

  if (pillarId === "social") {
    return (
      <div
        aria-hidden="true"
        className="flex flex-col gap-3 rounded-xl border border-border/80 bg-muted/45 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-foreground">@anggota_anonim</span>
          <div className="flex items-center gap-1.5">
            <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[10px] font-semibold text-primary">
              Lolos pra-moderasi
            </span>
            <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              Tanpa DM bebas
            </span>
          </div>
        </div>
        <div className="rounded-lg border border-border/80 bg-card p-3 text-xs leading-relaxed text-muted-foreground">
          Berbagi progres dan saling menguatkan tanpa tautan eksternal, tanpa
          nomor pribadi, dan selalu bisa melaporkan konten.
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="flex flex-col gap-2.5 rounded-xl border border-border/80 bg-muted/45 p-4 sm:p-5"
    >
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-primary">Kanal resmi Indonesia</span>
        <span className="text-[11px] text-muted-foreground">
          Terbuka tanpa login
        </span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {[
          { name: "AduanKonten", role: "Komdigi" },
          { name: "CekRekening.id", role: "Cek rekening" },
          { name: "Healing119.id", role: "Kemenkes RI" },
          { name: "Kontak OJK 157", role: "Literasi keuangan" },
        ].map((item) => (
          <div
            key={item.name}
            className="flex items-center justify-between gap-2 rounded-lg border border-border/80 bg-card px-3 py-2 text-xs"
          >
            <span className="font-semibold text-foreground">{item.name}</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              {item.role}
              <ExternalLink className="size-3 text-primary" />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function PillarPreviewCard({
  card,
  delayMs = 0,
}: {
  card: PillarCard;
  delayMs?: number;
}) {
  return (
    <div
      style={delayMs > 0 ? { animationDelay: `${delayMs}ms` } : undefined}
      className="panel-enter flex flex-col gap-2 py-5 first:pt-0 last:pb-0 sm:py-0 sm:first:pr-6 sm:last:pl-6"
    >
      <p className="text-xs font-semibold text-warm-cta">{card.tag}</p>
      <p className="text-lg font-bold tracking-tight text-foreground">
        {card.title}
      </p>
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
  const ActiveIcon = activePillar.icon;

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
    <div className="flex flex-col gap-6">
      <div
        role="tablist"
        aria-label="Lima pilar pemulihan Pulih"
        aria-orientation="horizontal"
        className="grid grid-cols-5 border-b border-border/80"
      >
        {PILLARS.map((pillar, index) => {
          const selected = pillar.id === activePillar.id;
          const Icon = pillar.icon;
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
                "relative flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 border-b-2 px-1 py-2 text-center transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring lg:flex-row lg:justify-start lg:gap-2.5 lg:px-4 lg:py-3 lg:text-left",
                selected
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
              )}
            >
              <Icon
                className={cn(
                  "size-4 shrink-0 transition-colors",
                  selected ? "text-primary" : "text-muted-foreground/80",
                )}
                aria-hidden="true"
              />
              <span className="flex min-w-0 flex-col">
                <span
                  className={cn(
                    "hidden tabular-nums-idr text-[11px] font-medium lg:inline",
                    selected ? "text-warm-cta" : "text-muted-foreground",
                  )}
                >
                  Pilar {pillar.step}
                </span>
                <span className="truncate text-[11px] font-semibold leading-tight lg:hidden">
                  {pillar.mobileLabel}
                </span>
                <span className="hidden truncate text-sm font-semibold lg:inline">
                  {pillar.tabLabel}
                </span>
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
        className="panel-enter grid overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[var(--card-elevated-shadow)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:grid-cols-12"
      >
        <div className="flex flex-col justify-between gap-5 border-b border-border/80 bg-secondary/55 p-5 sm:gap-6 sm:p-8 lg:col-span-5 lg:border-b-0 lg:border-r lg:p-9">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <ActiveIcon className="size-4" aria-hidden="true" />
              </span>
              <span className="tabular-nums-idr text-xs font-semibold text-primary">
                Pilar {activePillar.step} dari 05
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="text-xl font-bold leading-snug tracking-tight text-foreground sm:text-2xl">
                {activePillar.panelTitle}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {activePillar.description}
              </p>
            </div>

            <ul className="flex flex-col gap-2.5 border-t border-primary/15 pt-4">
              {activePillar.guarantees.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm text-foreground"
                >
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <Button asChild className="min-h-11 w-full rounded-xl px-5 font-semibold sm:w-fit">
            <Link
              href={activePillar.href}
              className="inline-flex items-center justify-center gap-1.5"
            >
              <span>{activePillar.cta}</span>
              <ChevronRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <div className="flex flex-col justify-between gap-5 p-5 sm:gap-6 sm:p-8 lg:col-span-7 lg:p-9">
          <div className="flex flex-col gap-3">
            <p className="text-xs font-semibold text-muted-foreground">
              Cuplikan alur di pilar ini
            </p>
            <PillarLivePreview pillarId={activePillar.id} />
          </div>

          <div className="flex flex-col gap-4 border-t border-border/80 pt-6">
            <p className="text-xs font-semibold text-muted-foreground">
              Fitur utama di pilar ini
            </p>
            <div className="grid divide-y divide-border/80 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <PillarPreviewCard card={activePillar.primary} delayMs={40} />
              <PillarPreviewCard card={activePillar.secondary} delayMs={110} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface FaqItem {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

export function PublicFaqAccordion({ items }: { items: readonly FaqItem[] }) {
  const [openIds, setOpenIds] = React.useState<ReadonlySet<string>>(
    () => new Set(),
  );

  function toggle(id: string) {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  return (
    <div className="divide-y divide-border/80 border-y border-border/80">
      {items.map((item) => {
        const isOpen = openIds.has(item.id);
        const panelId = `faq-panel-${item.id}`;
        return (
          <details key={item.id} open className="group">
            <summary
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={(event) => {
                event.preventDefault();
                toggle(item.id);
              }}
              className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-4 text-left text-[15px] font-semibold text-foreground transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-16 sm:gap-4 sm:py-5 sm:text-base [&::-webkit-details-marker]:hidden"
            >
              <span>{item.question}</span>
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full border transition-[background-color,border-color,color,transform] duration-300 ease-[var(--ease-pulih)] motion-reduce:transition-none",
                  isOpen
                    ? "rotate-45 border-primary bg-primary text-primary-foreground"
                    : "border-border text-muted-foreground",
                )}
              >
                <Plus className="size-4" aria-hidden="true" />
              </span>
            </summary>
            <div
              id={panelId}
              aria-hidden={!isOpen}
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-300 ease-[var(--ease-pulih)] motion-reduce:transition-none",
                isOpen
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0",
              )}
            >
              <div className="overflow-hidden">
                <div className="pb-4 pr-2 sm:pb-5 sm:pr-10">
                  <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                    {item.answer}
                  </p>
                </div>
              </div>
            </div>
          </details>
        );
      })}
    </div>
  );
}
