"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Compass,
  Info,
  RotateCcw,
  ShieldCheck,
  SkipForward,
} from "lucide-react";
import { CrisisReferralCard } from "@/components/shared/crisis-referral-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  DEFAULT_SCREENING_REFERRAL,
  EMPHASIZED_SCREENING_REFERRAL,
  REFLECTION_QUESTIONS,
  SCREENING_NON_CLINICAL_NOTICE,
  SCREENING_PRIVACY_GUARANTEE,
  STATIC_SCREENING_INSTRUMENT,
  summarizeReflection,
  type ScreeningStage,
} from "./constants";
import { useCurrentScreeningInstrument } from "./screening-api";

/**
 * Public non-clinical reflection flow (`/skrining`, `WBS 2.8`, `PRD F09`).
 * Holds all answers strictly in component state (`useState`) so guest responses
 * never leave the browser tab via network, storage, or URL parameters.
 */
export function ScreeningWorkspace() {
  const instrumentQuery = useCurrentScreeningInstrument();
  const isFallback = instrumentQuery.isError;
  const instrumentMode = (
    instrumentQuery.data ?? STATIC_SCREENING_INSTRUMENT
  ).mode;

  const [stage, setStage] = React.useState<ScreeningStage>("intro");
  const [stepIndex, setStepIndex] = React.useState(0);
  const [answers, setAnswers] = React.useState<Record<string, string>>({});

  const totalSteps = REFLECTION_QUESTIONS.length;
  const currentQuestion = REFLECTION_QUESTIONS[stepIndex] ?? REFLECTION_QUESTIONS[0];
  const selectedOptionValue = currentQuestion
    ? answers[currentQuestion.id] ?? null
    : null;

  const summary = React.useMemo(() => summarizeReflection(answers), [answers]);
  const referral = summary.urgentSupportRecommended
    ? EMPHASIZED_SCREENING_REFERRAL
    : DEFAULT_SCREENING_REFERRAL;

  const handleSelectOption = (questionId: string, value: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: value,
    }));
  };

  const handleSkipQuestion = () => {
    if (currentQuestion) {
      setAnswers((prev) => {
        if (!(currentQuestion.id in prev)) return prev;
        const next = { ...prev };
        delete next[currentQuestion.id];
        return next;
      });
    }
    if (stepIndex + 1 >= totalSteps) {
      setStage("summary");
      return;
    }
    setStepIndex((prev) => prev + 1);
  };

  const handleNext = () => {
    if (stepIndex + 1 >= totalSteps) {
      setStage("summary");
      return;
    }
    setStepIndex((prev) => prev + 1);
  };

  const handleBack = () => {
    if (stepIndex <= 0) {
      setStage("intro");
      return;
    }
    setStepIndex((prev) => prev - 1);
  };

  const handleReset = () => {
    setAnswers({});
    setStepIndex(0);
    setStage("intro");
  };

  const modeLabel = isFallback
    ? "Mode luring lokal aktif"
    : instrumentMode === "REFLECTION_ONLY"
      ? "Refleksi tanpa skor"
      : instrumentMode;

  const progressRatio = Math.max(
    1 / totalSteps,
    Math.min(1, (stepIndex + 1) / totalSteps),
  );

  return (
    <div className="flex flex-col gap-10 sm:gap-12">
      <header className="flex flex-col gap-4 border-b border-border pb-8 sm:gap-5 sm:pb-10">
        <p className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground">
          <Compass className="size-3.5 text-primary" aria-hidden="true" />
          <span>{modeLabel}</span>
        </p>
        <h1 className="font-display text-[2rem] font-bold leading-[1.08] tracking-[-0.025em] text-foreground sm:text-[3.25rem] sm:leading-[1.05] lg:text-[3.5rem]">
          Kenali Diri
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          {SCREENING_NON_CLINICAL_NOTICE}
        </p>
      </header>

      {isFallback ? (
        <Alert variant="muted" role="status">
          <Info className="mb-1 h-4 w-4 text-primary" aria-hidden="true" />
          <AlertTitle>Layanan sedang memakai mode refleksi luring</AlertTitle>
          <AlertDescription>
            Koneksi ke katalog instrumen tidak tersedia saat ini. Kamu tetap
            bisa menjalani seluruh refleksi anonim secara lokal tanpa mengirim
            data apa pun.
          </AlertDescription>
        </Alert>
      ) : null}

      {stage === "intro" ? (
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col gap-7 lg:col-span-7">
            <div className="flex flex-col gap-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-primary">
                <ShieldCheck className="size-4" aria-hidden="true" />
                <span>Anonim di perangkatmu</span>
              </div>
              <h2 className="text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
                Refleksi singkat tanpa login dan tanpa angka skor.
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {SCREENING_PRIVACY_GUARANTEE}
              </p>
            </div>

            <ol className="divide-y divide-border border-y border-border text-sm">
              <li className="flex items-start gap-3.5 py-4">
                <span className="tabular-nums-idr text-xs font-semibold text-warm-cta pt-0.5">
                  01
                </span>
                <p className="leading-relaxed text-foreground">
                  Terdiri dari {totalSteps} pertanyaan singkat yang semuanya
                  bisa kamu lewati kapan saja.
                </p>
              </li>
              <li className="flex items-start gap-3.5 py-4">
                <span className="tabular-nums-idr text-xs font-semibold text-warm-cta pt-0.5">
                  02
                </span>
                <p className="leading-relaxed text-foreground">
                  Tidak menampilkan skor klinis, label risiko, ataupun diagnosis
                  medis.
                </p>
              </li>
              <li className="flex items-start gap-3.5 py-4">
                <span className="tabular-nums-idr text-xs font-semibold text-warm-cta pt-0.5">
                  03
                </span>
                <p className="leading-relaxed text-foreground">
                  Seluruh pilihan hanya hidup di memori tab ini dan bisa kamu
                  hapus seketika.
                </p>
              </li>
            </ol>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Button
                type="button"
                className="min-h-11 w-full px-6 sm:w-auto"
                onClick={() => {
                  setStepIndex(0);
                  setStage("questions");
                }}
              >
                <span>Mulai refleksi anonim</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                asChild
                variant="outline"
                className="min-h-11 w-full px-5 sm:w-auto"
              >
                <Link href="/jeda">Butuh Jeda cepat?</Link>
              </Button>
            </div>

            <p className="text-xs leading-relaxed text-muted-foreground">
              Penyimpanan hasil ke akun belum dibuka karena instrumen berizin
              serta tinjauan profesional masih dalam proses validasi.
            </p>
          </div>

          <div className="lg:col-span-5">
            <CrisisReferralCard referral={DEFAULT_SCREENING_REFERRAL} />
          </div>
        </div>
      ) : null}

      {stage === "questions" && currentQuestion ? (
        <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-5 sm:p-8 lg:col-span-8">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="tabular-nums-idr font-semibold text-primary">
                  Pertanyaan {stepIndex + 1} dari {totalSteps}
                </span>
                <span className="text-muted-foreground">
                  Hanya tersimpan di memori halaman
                </span>
              </div>
              <div
                aria-hidden="true"
                className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full w-full origin-left rounded-full bg-primary transition-transform duration-300 ease-out"
                  style={{ transform: `scaleX(${progressRatio})` }}
                />
              </div>
            </div>

            <div
              key={currentQuestion.id}
              className="panel-enter flex flex-col gap-6"
            >
              <div className="flex flex-col gap-2">
                <p className="text-xs font-semibold text-warm-cta">
                  {currentQuestion.title}
                </p>
                <h2 className="text-xl font-bold leading-snug tracking-tight text-foreground sm:text-2xl">
                  {currentQuestion.prompt}
                </h2>
              </div>

              <fieldset className="flex flex-col gap-3">
                <legend className="sr-only">{currentQuestion.prompt}</legend>
                {currentQuestion.options.map((option) => {
                  const checked = selectedOptionValue === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={checked}
                      onClick={() =>
                        handleSelectOption(currentQuestion.id, option.value)
                      }
                      className={cn(
                        "flex min-h-13 items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left text-sm transition-[background-color,border-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:px-5 sm:text-base",
                        checked
                          ? "border-primary bg-secondary/75 font-semibold text-foreground"
                          : "border-border bg-background/60 text-foreground hover:border-primary/35 hover:bg-muted/60",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                          checked
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-muted-foreground/40 bg-card",
                        )}
                      >
                        {checked ? <Check className="size-3" /> : null}
                      </span>
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </fieldset>
            </div>

            <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  onClick={handleBack}
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Kembali</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-11"
                  onClick={handleSkipQuestion}
                >
                  <SkipForward className="h-4 w-4" aria-hidden="true" />
                  <span>Lewati pertanyaan ini</span>
                </Button>
              </div>

              <Button
                type="button"
                className="min-h-11 w-full px-6 sm:w-auto"
                onClick={handleNext}
                disabled={!selectedOptionValue}
              >
                <span>
                  {stepIndex + 1 >= totalSteps
                    ? "Lihat ringkasan refleksi"
                    : "Lanjut"}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <aside className="flex flex-col gap-5 lg:col-span-4">
            <div className="flex flex-col gap-3 rounded-xl border border-border/80 bg-muted/50 p-5">
              <p className="text-sm font-semibold text-foreground">
                Kontrol privasi cepat
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Tidak ada jawaban yang dikirim saat kamu berpindah atau
                menyelesaikan langkah.
              </p>
              <Button
                type="button"
                variant="outline"
                className="min-h-11 w-full bg-card"
                onClick={handleReset}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Hapus jawaban &amp; mulai ulang</span>
              </Button>
            </div>
            <CrisisReferralCard referral={DEFAULT_SCREENING_REFERRAL} />
          </aside>
        </div>
      ) : null}

      {stage === "summary" ? (
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="panel-enter flex flex-col gap-6 lg:col-span-7">
            <div className="flex flex-col gap-3">
              <p className="inline-flex w-fit items-center gap-2 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary">
                <span>Tanpa skor klinis</span>
              </p>
              <h2 className="text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
                Poin yang kamu catat secara lokal
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {summary.answeredCount} pertanyaan diisi, {summary.skippedCount}{" "}
                dilewati. {SCREENING_NON_CLINICAL_NOTICE}
              </p>
            </div>

            {summary.themes.length > 0 ? (
              <ul className="divide-y divide-border border-y border-border">
                {summary.themes.map((theme) => (
                  <li
                    key={theme}
                    className="flex items-start gap-3 py-4 text-sm leading-relaxed text-foreground sm:text-base"
                  >
                    <Check
                      className="mt-1 size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>{theme}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-xl border border-border bg-muted/50 px-5 py-4 text-sm leading-relaxed text-muted-foreground">
                Semua pertanyaan dilewati. Tidak apa-apa — kamu tetap bisa
                membuka panduan Jeda, bahan bacaan, atau rujukan bantuan di
                bawah ini kapan saja.
              </p>
            )}

            <div className="flex flex-col gap-3 pt-1">
              <p className="text-xs font-medium text-muted-foreground">
                Langkah opsional berikutnya (dapat diabaikan)
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button asChild className="min-h-11 w-full px-5 sm:w-auto">
                  <Link href="/jeda">
                    <Compass className="h-4 w-4" aria-hidden="true" />
                    <span>Buka Jeda Sejenak</span>
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="min-h-11 w-full px-5 sm:w-auto"
                >
                  <Link href="/edukasi">
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                    <span>Baca Kenali Judol</span>
                  </Link>
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
              <Button
                type="button"
                variant="ghost"
                className="min-h-11"
                onClick={() => {
                  setStepIndex(totalSteps - 1);
                  setStage("questions");
                }}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Kembali ke pertanyaan terakhir</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                onClick={handleReset}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Hapus dari memori &amp; ulangi</span>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <CrisisReferralCard
              referral={referral}
              announce={summary.urgentSupportRecommended}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
