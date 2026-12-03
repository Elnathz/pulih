"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  Info,
  RotateCcw,
  ShieldCheck,
  SkipForward,
} from "lucide-react";
import { CrisisReferralCard } from "@/components/shared/crisis-referral-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6 lg:py-10">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">Kenali Diri · Anonim & Lokal</Badge>
          <Badge variant="outline">
            {isFallback
              ? "Mode luring lokal aktif"
              : instrumentMode === "REFLECTION_ONLY"
                ? "Refleksi tanpa skor"
                : instrumentMode}
          </Badge>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Kenali Diri
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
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
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <Card className="lg:col-span-7">
            <CardHeader className="gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Privasi refleksi anonim</span>
              </div>
              <CardTitle className="text-xl">
                Refleksi terstruktur tanpa login dan tanpa skor
              </CardTitle>
              <CardDescription className="leading-relaxed">
                {SCREENING_PRIVACY_GUARANTEE}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <ul className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-4 text-sm text-foreground">
                <li>1. Terdiri dari {totalSteps} pertanyaan singkat yang semuanya bisa dilewati.</li>
                <li>2. Tidak menampilkan angka skor klinis atau label diagnosis.</li>
                <li>3. Kamu bisa menghapus pilihan dari memori halaman kapan saja.</li>
              </ul>

              <div className="rounded-lg border border-dashed border-border bg-card p-4 text-xs leading-relaxed text-muted-foreground">
                <p className="font-medium text-foreground">
                  Tentang simpan hasil personal ke akun
                </p>
                <p className="mt-1">
                  Mode terverifikasi dan penyimpanan hasil ke akun belum dibuka
                  karena instrumen berizin serta tinjauan profesional (Gate G02)
                  sedang dalam tahap validasi. Gunakan refleksi anonim ini
                  secara bebas tanpa akun.
                </p>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <Button
                  type="button"
                  className="min-h-11"
                  onClick={() => {
                    setStepIndex(0);
                    setStage("questions");
                  }}
                >
                  <span>Mulai refleksi anonim</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button asChild variant="outline" className="min-h-11">
                  <Link href="/jeda">Butuh Jeda cepat?</Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="lg:col-span-5">
            <CrisisReferralCard referral={DEFAULT_SCREENING_REFERRAL} />
          </div>
        </div>
      ) : null}

      {stage === "questions" && currentQuestion ? (
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <Card className="lg:col-span-8">
            <CardHeader className="gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="outline">
                  Pertanyaan {stepIndex + 1} dari {totalSteps}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  Hanya tersimpan di memori halaman
                </span>
              </div>
              <div
                aria-hidden="true"
                className="h-2 w-full overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${Math.round(((stepIndex + 1) / totalSteps) * 100)}%` }}
                />
              </div>
              <CardTitle className="text-xl">{currentQuestion.title}</CardTitle>
              <CardDescription className="text-base text-foreground/90">
                {currentQuestion.prompt}
              </CardDescription>
            </CardHeader>

            <CardContent className="flex flex-col gap-6">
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
                        "flex min-h-11 flex-col items-start gap-1 rounded-lg border px-4 py-3 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        checked
                          ? "border-primary bg-secondary font-medium text-foreground"
                          : "border-border bg-card text-foreground hover:bg-accent",
                      )}
                    >
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </fieldset>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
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
                  className="min-h-11"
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
            </CardContent>
          </Card>

          <div className="flex flex-col gap-4 lg:col-span-4">
            <Card>
              <CardHeader className="gap-1.5">
                <CardTitle className="text-base">Kontrol privasi cepat</CardTitle>
                <CardDescription className="text-xs leading-relaxed">
                  Tidak ada jawaban yang dikirim saat kamu berpindah atau
                  menyelesaikan langkah.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 w-full"
                  onClick={handleReset}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Hapus jawaban & mulai ulang</span>
                </Button>
              </CardContent>
            </Card>
            <CrisisReferralCard referral={DEFAULT_SCREENING_REFERRAL} />
          </div>
        </div>
      ) : null}

      {stage === "summary" ? (
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="flex flex-col gap-6 lg:col-span-7">
            <Card>
              <CardHeader className="gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">Ringkasan refleksi anonim</Badge>
                  <Badge variant="outline">Tanpa skor klinis</Badge>
                </div>
                <CardTitle className="text-xl">
                  Poin yang kamu catat secara lokal
                </CardTitle>
                <CardDescription>
                  {summary.answeredCount} pertanyaan diisi, {summary.skippedCount}{" "}
                  dilewati. {SCREENING_NON_CLINICAL_NOTICE}
                </CardDescription>
              </CardHeader>

              <CardContent className="flex flex-col gap-5">
                {summary.themes.length > 0 ? (
                  <ul className="flex flex-col gap-2.5">
                    {summary.themes.map((theme) => (
                      <li
                        key={theme}
                        className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-foreground"
                      >
                        {theme}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="rounded-lg border border-dashed border-border px-4 py-3 text-sm text-muted-foreground">
                    Semua pertanyaan dilewati. Tidak apa-apa — kamu tetap bisa
                    membuka panduan Jeda, bahan bacaan, atau rujukan bantuan di
                    bawah ini kapan saja.
                  </p>
                )}

                <div className="flex flex-col gap-3 border-t border-border pt-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    Langkah opsional berikutnya (dapat diabaikan)
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    <Button asChild className="min-h-11">
                      <Link href="/jeda">
                        <Compass className="h-4 w-4" aria-hidden="true" />
                        <span>Buka Jeda Sejenak</span>
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="min-h-11">
                      <Link href="/edukasi">
                        <BookOpen className="h-4 w-4" aria-hidden="true" />
                        <span>Baca Kenali Judol</span>
                      </Link>
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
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
                    <span>Hapus dari memori & ulangi</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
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
