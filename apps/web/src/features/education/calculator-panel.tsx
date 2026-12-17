"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Calculator, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatIdr } from "@/lib/format";
import { cn } from "@/lib/utils";
import { MAX_FREQUENCY, calculateLoss } from "./calculator";

type Outcome =
  | { state: "idle" }
  | { state: "error"; field: "amountIdr" | "frequency"; message: string }
  | { state: "done"; monthlyIdr: bigint; yearlyIdr: bigint };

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
      className="grid gap-6 overflow-hidden rounded-2xl border border-border/80 bg-card p-6 sm:p-8 lg:grid-cols-12 lg:gap-8"
    >
      <div className="flex flex-col gap-5 lg:col-span-7">
        <div className="flex flex-col gap-2">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border/80 bg-muted/60 px-3 py-1 text-xs font-medium text-muted-foreground">
            <Calculator className="size-3.5 text-foreground/70" aria-hidden="true" />
            <span>Kalkulator Dampak Judi Online</span>
          </span>
          <h1
            id="kalkulator-judul"
            className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
          >
            Hitung estimasi pengeluaran
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Masukkan perkiraan nominal sekali deposit atau taruhan dan seberapa
            sering dalam sebulan untuk melihat total dana yang sebenarnya keluar
            — sekaligus berapa yang bisa diselamatkan bila berhenti.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="kalkulator-nominal" className="text-sm font-medium">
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
                className="tabular-nums-idr rounded-xl"
              />
              <p
                id="kalkulator-nominal-hint"
                className="text-xs text-muted-foreground"
              >
                Isi angka saja tanpa titik atau tanda, contoh: 50000.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {AMOUNT_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setAmountIdr(preset.value)}
                    className={cn(
                      "min-h-8 rounded-lg border px-2.5 text-xs font-medium tabular-nums-idr transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      amountIdr === preset.value
                        ? "border-foreground bg-foreground text-background"
                        : "border-border/80 bg-background text-muted-foreground hover:border-foreground/40 hover:text-foreground",
                    )}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              {amountError ? (
                <p
                  id="kalkulator-nominal-error"
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {amountError}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="kalkulator-frekuensi"
                className="text-sm font-medium"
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
                className="tabular-nums-idr rounded-xl"
              />
              <p className="text-xs text-muted-foreground">
                Berapa kali rata-rata bermain dalam satu bulan.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {FREQ_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setFrequency(preset.value)}
                    className={cn(
                      "min-h-8 rounded-lg border px-2.5 text-xs font-medium tabular-nums-idr transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      frequency === preset.value
                        ? "border-foreground bg-foreground text-background"
                        : "border-border/80 bg-background text-muted-foreground hover:border-foreground/40 hover:text-foreground",
                    )}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              {frequencyError ? (
                <p
                  id="kalkulator-frekuensi-error"
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {frequencyError}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" className="rounded-xl px-6 font-semibold">
              Hitung estimasi
            </Button>
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck
                className="size-3.5 text-foreground/65"
                aria-hidden="true"
              />
              <span>Dihitung lokal di perangkatmu, tidak dikirim ke server</span>
            </span>
          </div>
        </form>
      </div>

      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border/80 bg-muted/55 p-5 sm:p-6 lg:col-span-5">
        {outcome.state === "done" ? (
          <div
            role="status"
            aria-live="polite"
            className="flex h-full flex-col justify-between gap-5"
          >
            <div className="flex flex-col gap-3">
              <p className="text-xs font-semibold text-muted-foreground">
                Estimasi, bukan catatan resmi
              </p>
              <div className="flex flex-col gap-3">
                <div className="rounded-xl border border-border/80 bg-card px-4 py-3.5">
                  <p className="text-xs text-muted-foreground">
                    Perkiraan keluar per bulan
                  </p>
                  <strong className="mt-1 block tabular-nums-idr text-2xl font-bold tracking-tight text-foreground">
                    {formatIdr(outcome.monthlyIdr.toString())}
                  </strong>
                </div>
                <div className="rounded-xl border border-border/80 bg-card px-4 py-3.5">
                  <p className="text-xs text-muted-foreground">
                    Setara per tahun bila polanya sama
                  </p>
                  <strong className="mt-1 block tabular-nums-idr text-2xl font-bold tracking-tight text-primary">
                    {formatIdr(outcome.yearlyIdr.toString())}
                  </strong>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 border-t border-border/80 pt-3 text-xs text-muted-foreground">
              <p className="leading-relaxed">
                Angka ini bisa menjadi dana darurat, cicilan pokok, atau biaya
                kebutuhan keluarga bila dialihkan pelan-pelan.
              </p>
              <Link
                href="/jeda"
                className="inline-flex min-h-9 w-fit items-center gap-1.5 font-semibold text-primary underline underline-offset-4 hover:text-primary/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span>Mulai latih jeda saat dorongan muncul</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex h-full flex-col justify-between gap-5">
            <div className="flex flex-col gap-3">
              <p className="text-xs font-semibold text-muted-foreground">
                Hasil perkiraan dana
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Isi nominal dan frekuensi di sebelah kiri, lalu tekan{" "}
                <strong className="font-semibold text-foreground">
                  Hitung estimasi
                </strong>{" "}
                untuk melihat total dana yang bisa diselamatkan per bulan dan
                per tahun.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="rounded-xl border border-border/80 bg-card px-3.5 py-3">
                  <p className="text-[11px] text-muted-foreground">Per bulan</p>
                  <p className="mt-1 tabular-nums-idr text-base font-semibold text-muted-foreground">
                    Rp —
                  </p>
                </div>
                <div className="rounded-xl border border-border/80 bg-card px-3.5 py-3">
                  <p className="text-[11px] text-muted-foreground">Per tahun</p>
                  <p className="mt-1 tabular-nums-idr text-base font-semibold text-muted-foreground">
                    Rp —
                  </p>
                </div>
              </div>
            </div>

            <p className="border-t border-border/80 pt-3 text-xs leading-relaxed text-muted-foreground">
              Berguna untuk menyadari dampak jangka panjang sebelum mengambil
              keputusan deposit, tanpa membuat akun dan tanpa menyimpan riwayat.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
