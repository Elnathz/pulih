"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  Flame,
  MessageSquare,
  ShieldCheck,
  Wallet,
  Wind,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { calculateLoss, MAX_FREQUENCY } from "@/features/education/calculator";
import { formatIdr } from "@/lib/format";
import { cn } from "@/lib/utils";

interface PillarCard {
  title: string;
  subtitle: string;
  badge: string;
  description: string;
  icon: LucideIcon;
}

interface PillarDetail {
  id: string;
  step: string;
  tabLabel: string;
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
    title: "Kesadaran dan Edukasi",
    icon: BookOpen,
    panelTitle: "Kesadaran dan Edukasi: Kenali Judol & Kenali Diri",
    description:
      "Pahami mekanisme dorongan lewat bacaan faktual, hitung ulang dana yang bisa dialihkan secara lokal, dan jalani refleksi anonim di perangkatmu.",
    primary: {
      title: "Kenali Judol",
      subtitle: "Artikel & kalkulator dampak",
      badge: "Terbuka",
      description: "Artikel terkurasi dan kalkulator pengeluaran tanpa login.",
      icon: BookOpen,
    },
    secondary: {
      title: "Kenali Diri",
      subtitle: "Refleksi anonim di perangkat",
      badge: "Anonim",
      description: "Jawaban tamu hanya di memori browser, tanpa dikirim ke server.",
      icon: ShieldCheck,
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
    title: "Pemulihan Perilaku",
    icon: Flame,
    panelTitle: "Pemulihan Perilaku: Jeda & Nyala",
    description:
      "Kelola dorongan sesaat dengan panduan Jeda yang bisa dibuka tanpa login, lalu catat rutinitas harianmu di Nyala secara jujur.",
    primary: {
      title: "Panduan Jeda",
      subtitle: "Latihan napas & pengalihan impuls",
      badge: "Siap luring",
      description: "Dapat diakses langsung saat dorongan muncul, dengan fallback luring.",
      icon: Wind,
    },
    secondary: {
      title: "Check-in Nyala",
      subtitle: "Catatan harian tanpa hukuman",
      badge: "Fleksibel",
      description: "Kekambuhan dicatat apa adanya, tanpa menghapus pencapaian sebelumnya.",
      icon: Flame,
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
    step: "03",
    tabLabel: "Ekonomi",
    title: "Pemulihan Ekonomi",
    icon: Briefcase,
    panelTitle: "Pemulihan Ekonomi: Keuangan & Karya",
    description:
      "Catat pemasukan, pengeluaran, serta pokok utang secara terpisah dan jelajahi pekerjaan sah berbasis keahlian dari mitra terverifikasi.",
    primary: {
      title: "Keuangan Manual",
      subtitle: "Pencatatan pemasukan & pokok utang",
      badge: "Privat",
      description: "Tanpa menghubungkan rekening bank dan tanpa auto-transfer.",
      icon: Wallet,
    },
    secondary: {
      title: "Karya Terverifikasi",
      subtitle: "Kerja sah berbasis keahlian",
      badge: "Non-escrow",
      description: "Tanpa deposit atau biaya daftar. Kelayakan dinilai dari kemampuan kerja.",
      icon: Briefcase,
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
    title: "Dukungan Sosial Termoderasi",
    icon: MessageSquare,
    panelTitle: "Dukungan Sosial: Ruang Cerita",
    description:
      "Berbagi pengalaman pemulihan dengan sesama anggota secara anonim menggunakan username, dijaga oleh filter teks dan moderasi manusia.",
    primary: {
      title: "Pra-moderasi Ketat",
      subtitle: "Kiriman ditinjau sebelum tampil",
      badge: "Terjaga",
      description: "Kiriman ditinjau sebelum tampil publik untuk menahan tautan judi.",
      icon: ShieldCheck,
    },
    secondary: {
      title: "Tanpa DM Bebas",
      subtitle: "Tanpa kontak pribadi",
      badge: "Privat",
      description: "Mencegah ajakan pribadi, pinjaman ilegal, atau promosi terselubung.",
      icon: MessageSquare,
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
    title: "Perlindungan Digital",
    icon: ShieldCheck,
    panelTitle: "Perlindungan Digital: Lapor & Rekening",
    description:
      "Akses cepat ke kanal resmi pemerintah Indonesia untuk melaporkan konten perjudian daring, mengecek rekening terindikasi ilegal, dan rujukan krisis.",
    primary: {
      title: "AduanKonten & CekRekening",
      subtitle: "Pelaporan situs dan rekening",
      badge: "Resmi",
      description: "Tautan langsung ke portal resmi pelaporan situs dan rekening.",
      icon: ShieldCheck,
    },
    secondary: {
      title: "Healing119 & OJK",
      subtitle: "Rujukan informasi resmi",
      badge: "Terbuka",
      description: "Rujukan layanan informasi kesehatan jiwa Kemenkes RI dan literasi OJK.",
      icon: BookOpen,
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
    <div className="grid items-center gap-8 rounded-2xl bg-primary p-6 text-primary-foreground [--ring:var(--primary-foreground)] sm:p-8 lg:grid-cols-12 lg:gap-10 lg:p-10">
      <div className="flex flex-col gap-7 lg:col-span-6">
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
            <div className="flex flex-wrap gap-1.5 pt-0.5" role="group" aria-label="Pilih nominal cepat">
              {AMOUNT_PRESETS.map((preset) => {
                const active = perSession === preset.value;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPerSession(preset.value)}
                    className={cn(
                      "min-h-9 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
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

      <div className="flex flex-col gap-5 rounded-xl border border-primary-foreground/20 bg-primary-foreground/10 p-5 sm:p-7 lg:col-span-6">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-primary-foreground/75">
            Estimasi dana yang dapat dialihkan
          </span>
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <p className="tabular-nums-idr text-3xl font-bold tracking-tight text-primary-foreground sm:text-4xl xl:text-[2.75rem]">
              {formatIdr(monthlyIdr)}
            </p>
            <span className="text-sm font-medium text-primary-foreground/75">
              / bulan
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-primary-foreground/15 pt-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1 rounded-lg bg-primary-foreground/10 px-3.5 py-3">
            <span className="text-xs text-primary-foreground/70">
              Proyeksi 6 bulan
            </span>
            <p className="tabular-nums-idr text-lg font-bold text-primary-foreground">
              {formatIdr(halfYearlyIdr)}
            </p>
          </div>
          <div className="flex flex-col gap-1 rounded-lg bg-primary-foreground/10 px-3.5 py-3">
            <span className="text-xs text-primary-foreground/70">
              Proyeksi 1 tahun
            </span>
            <p className="tabular-nums-idr text-lg font-bold text-primary-foreground">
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
            href="/edukasi#kalkulator"
            className="inline-flex items-center justify-center gap-2"
          >
            <span>Buka kalkulator lengkap di Edukasi</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Button>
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
  const Icon = card.icon;
  return (
    <div
      style={delayMs > 0 ? { animationDelay: `${delayMs}ms` } : undefined}
      className="panel-enter flex flex-col gap-3 rounded-2xl border border-border/80 bg-muted/45 p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-card text-primary ring-1 ring-border">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary">
          {card.badge}
        </span>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-base font-semibold text-foreground">{card.title}</p>
        <p className="text-xs font-medium text-muted-foreground">
          {card.subtitle}
        </p>
      </div>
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
    <div className="flex flex-col gap-5">
      <div
        role="tablist"
        aria-label="Lima pilar pemulihan Pulih"
        aria-orientation="horizontal"
        className="flex gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-5 lg:gap-3 lg:overflow-visible lg:pb-0"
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
                "flex min-h-12 shrink-0 items-center gap-2.5 rounded-xl border px-4 py-3 text-left transition-[background-color,border-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:shrink",
                selected
                  ? "border-primary bg-primary text-primary-foreground shadow-xs"
                  : "border-border bg-card text-foreground/85 hover:border-primary/35 hover:bg-muted/60",
              )}
            >
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-lg",
                  selected
                    ? "bg-primary-foreground/15 text-primary-foreground"
                    : "bg-secondary text-primary",
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <span className="flex min-w-0 flex-col">
                <span
                  className={cn(
                    "tabular-nums-idr text-[11px] font-medium",
                    selected
                      ? "text-primary-foreground/75"
                      : "text-muted-foreground",
                  )}
                >
                  Pilar {pillar.step}
                </span>
                <span className="whitespace-nowrap text-sm font-semibold lg:truncate">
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
        className="panel-enter grid overflow-hidden rounded-2xl border border-border bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:grid-cols-12"
      >
        <div className="flex flex-col justify-between gap-6 border-b border-border/80 bg-secondary/65 p-6 sm:p-8 lg:col-span-5 lg:border-b-0 lg:border-r lg:p-10">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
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
              className="inline-flex items-center justify-center gap-2"
            >
              <span>{activePillar.cta}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <div className="flex flex-col justify-center gap-5 p-6 sm:p-8 lg:col-span-7 lg:p-10">
          <p className="text-xs font-semibold text-muted-foreground">
            Fitur utama di pilar ini
          </p>
          <div className="grid gap-5 sm:grid-cols-2 sm:gap-6">
            <PillarPreviewCard card={activePillar.primary} delayMs={40} />
            <PillarPreviewCard card={activePillar.secondary} delayMs={110} />
          </div>
        </div>
      </div>
    </div>
  );
}
