"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { VantaFogCanvas } from "@/components/shared/vanta-fog-canvas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatIdr } from "@/lib/format";
import { cn } from "@/lib/utils";
import { MAX_FREQUENCY, calculateLoss } from "./calculator";

type Outcome =
  | { state: "idle" }
  | { state: "error"; field: "amountIdr" | "frequency"; message: string }
  | { state: "done"; monthlyIdr: bigint; halfYearIdr: bigint; yearlyIdr: bigint };

const AMOUNT_PRESETS = [
  { value: "50000", label: "Rp 50 rb" },
  { value: "100000", label: "Rp 100 rb" },
  { value: "250000", label: "Rp 250 rb" },
  { value: "1000000", label: "Rp 1 jt" },
] as const;

const FREQ_PRESETS = [
  { value: "4", label: "4× / bln" },
  { value: "15", label: "15× / bln" },
  { value: "30", label: "30× / bln" },
] as const;

/**
 * F01 spending estimator (PRD FR-01.2). Local-only math, nothing is sent to the
 * server. Labels say "estimasi" because the projection is not a record.
 */
export function CalculatorPanel() {
  const [amountIdr, setAmountIdr] = React.useState("");
  const [frequency, setFrequency] = React.useState("");
  const [outcome, setOutcome] = React.useState<Outcome>({ state: "idle" });

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = calculateLoss({ amountIdr, frequency });
    if (!result.ok) {
      setOutcome({ state: "error", field: result.field, message: result.message });
      return;
    }
    setOutcome({
      state: "done",
      monthlyIdr: result.monthlyIdr,
      halfYearIdr: result.monthlyIdr * BigInt(6),
      yearlyIdr: result.yearlyIdr,
    });
  }

  const amountError =
    outcome.state === "error" && outcome.field === "amountIdr"
      ? outcome.message
      : undefined;
  const frequencyError =
    outcome.state === "error" && outcome.field === "frequency"
      ? outcome.message
      : undefined;

  return (
    <section
      aria-labelledby="kalkulator-judul"
      className="dash-card-enter grid overflow-hidden rounded-3xl border border-border/75 bg-card shadow-[0_18px_40px_-18px_rgba(24,71,53,0.18),0_4px_12px_-4px_rgba(24,71,53,0.06)] lg:grid-cols-12"
    >
      <div className="flex flex-col justify-between gap-6 p-5 sm:p-8 lg:col-span-7 lg:p-10">
        <div className="flex flex-col gap-2">
          <h1
            id="kalkulator-judul"
            className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            Hitung estimasi pengeluaran
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Masukkan perkiraan nominal sekali deposit atau taruhan dan seberapa
            sering dalam sebulan untuk melihat total dana yang sebenarnya keluar,
            sekaligus berapa yang bisa diselamatkan bila berhenti.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6" noValidate>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label
                htmlFor="kalkulator-nominal"
                className="text-sm font-semibold text-foreground"
              >
                Nominal sekali (Rupiah)
              </label>
              <Input
                id="kalkulator-nominal"
                name="amountIdr"
                inputMode="numeric"
                value={amountIdr}
                onChange={(event) => setAmountIdr(event.target.value)}
                aria-invalid={amountError ? true : undefined}
                aria-describedby={
                  amountError
                    ? "kalkulator-nominal-hint kalkulator-nominal-error"
                    : "kalkulator-nominal-hint"
                }
                placeholder="50000"
                className="min-h-11 tabular-nums-idr rounded-xl border-border/80 bg-background/70"
              />
              <p
                id="kalkulator-nominal-hint"
                className="text-xs text-muted-foreground"
              >
                Isi angka saja tanpa titik atau tanda, contoh: 50000.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {AMOUNT_PRESETS.map((preset) => {
                  const active = amountIdr === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setAmountIdr(preset.value)}
                      className={cn(
                        "min-h-10 rounded-xl border px-3 text-xs font-semibold tabular-nums-idr transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        active
                          ? "border-primary bg-primary text-primary-foreground shadow-[var(--control-shadow)]"
                          : "border-border/80 bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
                      )}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              {amountError ? (
                <p
                  id="kalkulator-nominal-error"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {amountError}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <label
                htmlFor="kalkulator-frekuensi"
                className="text-sm font-semibold text-foreground"
              >
                Frekuensi per bulan (0–{MAX_FREQUENCY})
              </label>
              <Input
                id="kalkulator-frekuensi"
                name="frequency"
                inputMode="numeric"
                value={frequency}
                onChange={(event) => setFrequency(event.target.value)}
                aria-invalid={frequencyError ? true : undefined}
                aria-describedby={
                  frequencyError ? "kalkulator-frekuensi-error" : undefined
                }
                placeholder="15"
                className="min-h-11 tabular-nums-idr rounded-xl border-border/80 bg-background/70"
              />
              <p className="text-xs text-muted-foreground">
                Berapa kali rata-rata bermain dalam satu bulan.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {FREQ_PRESETS.map((preset) => {
                  const active = frequency === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setFrequency(preset.value)}
                      className={cn(
                        "min-h-10 rounded-xl border px-3 text-xs font-semibold tabular-nums-idr transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        active
                          ? "border-primary bg-primary text-primary-foreground shadow-[var(--control-shadow)]"
                          : "border-border/80 bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
                      )}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              {frequencyError ? (
                <p
                  id="kalkulator-frekuensi-error"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {frequencyError}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <Button
              type="submit"
              className="min-h-11 rounded-xl px-6 font-semibold shadow-[var(--control-shadow)]"
            >
              Hitung estimasi
            </Button>
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck
                className="size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>Dihitung lokal di perangkatmu, tidak dikirim ke server</span>
            </span>
          </div>
        </form>
      </div>

      <div className="relative flex flex-col justify-between gap-6 overflow-hidden bg-primary p-5 text-primary-foreground [--ring:var(--primary-foreground)] sm:p-8 lg:col-span-5 lg:p-9">
        <VantaFogCanvas intensity={0.86} />

        {outcome.state === "done" ? (
          <div
            role="status"
            aria-live="polite"
            className="relative flex h-full flex-col justify-between gap-6"
          >
            <div className="flex flex-col gap-4">
              <p className="text-xs font-semibold text-primary-foreground/75">
                Estimasi, bukan catatan resmi
              </p>

              <div className="flex flex-col gap-1 border-b border-primary-foreground/15 pb-5">
                <p className="text-xs text-primary-foreground/75">
                  Perkiraan keluar per bulan
                </p>
                <strong className="font-display tabular-nums-idr text-3xl font-bold tracking-tight text-primary-foreground sm:text-4xl">
                  {formatIdr(outcome.monthlyIdr.toString())}
                </strong>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-primary-foreground/15 bg-primary-foreground/10 p-3.5 backdrop-blur-xs">
                  <p className="text-[11px] text-primary-foreground/75">
                    Proyeksi 6 bulan
                  </p>
                  <p className="mt-1 font-display tabular-nums-idr text-base font-bold text-primary-foreground sm:text-lg">
                    {formatIdr(outcome.halfYearIdr.toString())}
                  </p>
                </div>
                <div className="rounded-xl border border-primary-foreground/15 bg-primary-foreground/10 p-3.5 backdrop-blur-xs">
                  <p className="text-[11px] text-primary-foreground/75">
                    Setara per tahun
                  </p>
                  <strong className="mt-1 block font-display tabular-nums-idr text-base font-bold text-primary-foreground sm:text-lg">
                    {formatIdr(outcome.yearlyIdr.toString())}
                  </strong>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3.5 border-t border-primary-foreground/15 pt-4">
              <p className="text-xs leading-relaxed text-primary-foreground/80">
                Dana ini bisa dialihkan pelan-pelan untuk dana darurat, cicilan
                pokok, atau kebutuhan keluarga.
              </p>
              <Button
                asChild
                variant="secondary"
                className="min-h-11 w-full justify-center gap-2 rounded-xl bg-card font-semibold text-foreground hover:bg-card/90"
              >
                <Link href="/jeda">
                  <span>Mulai latih jeda saat dorongan muncul</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="relative flex h-full flex-col justify-between gap-6">
            <div className="flex flex-col gap-4">
              <p className="text-xs font-semibold text-primary-foreground/75">
                Hasil perkiraan dana
              </p>
              <p className="text-sm leading-relaxed text-primary-foreground/85">
                Isi nominal dan frekuensi di sebelah kiri, lalu tekan{" "}
                <strong className="font-semibold text-primary-foreground">
                  Hitung estimasi
                </strong>{" "}
                untuk melihat total dana yang bisa diselamatkan per bulan dan
                per tahun.
              </p>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="rounded-xl border border-primary-foreground/15 bg-primary-foreground/10 px-4 py-3.5">
                  <p className="text-[11px] text-primary-foreground/75">
                    Per bulan
                  </p>
                  <p className="mt-1 font-display tabular-nums-idr text-lg font-bold text-primary-foreground/85">
                    Rp —
                  </p>
                </div>
                <div className="rounded-xl border border-primary-foreground/15 bg-primary-foreground/10 px-4 py-3.5">
                  <p className="text-[11px] text-primary-foreground/75">
                    Per tahun
                  </p>
                  <p className="mt-1 font-display tabular-nums-idr text-lg font-bold text-primary-foreground/85">
                    Rp —
                  </p>
                </div>
              </div>
            </div>

            <p className="border-t border-primary-foreground/15 pt-4 text-xs leading-relaxed text-primary-foreground/75">
              Membantu melihat dampak jangka panjang sebelum mengambil keputusan
              deposit, tanpa membuat akun dan tanpa menyimpan riwayat.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
