"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatIdr } from "@/lib/format";
import { MAX_FREQUENCY, calculateLoss } from "./calculator";

type Outcome =
  | { state: "idle" }
  | { state: "error"; field: "amountIdr" | "frequency"; message: string }
  | { state: "done"; monthlyIdr: bigint; yearlyIdr: bigint };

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

  const amountError = outcome.state === "error" && outcome.field === "amountIdr"
    ? outcome.message
    : undefined;
  const frequencyError = outcome.state === "error" && outcome.field === "frequency"
    ? outcome.message
    : undefined;

  return (
    <section
      aria-labelledby="kalkulator-judul"
      className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5"
    >
      <div className="flex flex-col gap-1">
        <h2 id="kalkulator-judul" className="text-lg font-semibold tracking-tight">
          Hitung estimasi pengeluaran
        </h2>
        <p className="text-sm text-muted-foreground">
          Perkiraan kasar dari nominal dan frekuensi. Dihitung di perangkatmu,
          tidak dikirim ke server.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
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
              className="tabular-nums-idr"
            />
            <p id="kalkulator-nominal-hint" className="text-xs text-muted-foreground">
              Isi angka saja tanpa titik atau tanda, contoh: 50000.
            </p>
            {amountError ? (
              <p id="kalkulator-nominal-error" role="alert" className="text-sm text-destructive">
                {amountError}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="kalkulator-frekuensi" className="text-sm font-medium">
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
              className="tabular-nums-idr"
            />
            {frequencyError ? (
              <p id="kalkulator-frekuensi-error" role="alert" className="text-sm text-destructive">
                {frequencyError}
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <Button type="submit">Hitung estimasi</Button>
        </div>
      </form>

      {outcome.state === "done" ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col gap-2 rounded-md bg-muted p-4 text-sm"
        >
          <p className="font-medium text-foreground">Estimasi, bukan catatan resmi</p>
          <p className="text-muted-foreground">
            Sekitar{" "}
            <strong className="tabular-nums-idr text-foreground">
              {formatIdr(outcome.monthlyIdr.toString())}
            </strong>{" "}
            per bulan.
          </p>
          <p className="text-muted-foreground">
            Setara{" "}
            <strong className="tabular-nums-idr text-foreground">
              {formatIdr(outcome.yearlyIdr.toString())}
            </strong>{" "}
            per tahun bila polanya sama.
          </p>
        </div>
      ) : null}
    </section>
  );
}