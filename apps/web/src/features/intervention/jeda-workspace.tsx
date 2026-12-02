"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Info,
  WifiOff,
} from "lucide-react";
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
import { Checkbox } from "@/components/ui/checkbox";
import { useActiveConsents } from "@/features/auth/consent-api";
import { useSession } from "@/features/auth/use-session";
import { cn } from "@/lib/utils";
import {
  INTERVENTION_TRIGGER_OPTIONS,
  buildStaticCrisisReferral,
  computeHighDistress,
  getStaticFallbackTemplate,
  getTriggerMeta,
  optionRequiresLogin,
  type InterventionSession,
  type InterventionTemplateWithSource,
  type InterventionTrigger,
} from "./constants";
import { CrisisReferralCard } from "./crisis-referral-card";
import {
  useInterventionSessions,
  useInterventionTemplates,
  useJedaProfile,
  useOptionalConsentVersions,
} from "./intervention-api";
import { JedaSavePanel } from "./jeda-save-panel";
import { JedaSessionHistory } from "./jeda-session-history";
import { UrgeLevelPicker } from "./urge-level-picker";

/**
 * Interactive public Jeda guide (`WBS 2.6`, `PRD F11`, `TDD T11`, `D-026`).
 *
 * Key product invariants enforced here:
 * - Zero mandatory countdown timer or login requirement.
 * - Static local fallback takes over immediately whenever the API fails.
 * - Skipping steps always preserves access to support options and crisis referral.
 * - Karya is hidden whenever distress reaches the high-distress threshold (>= 8).
 */
export function JedaWorkspace() {
  const session = useSession();

  const [selectedTrigger, setSelectedTrigger] =
    React.useState<InterventionTrigger | null>(null);
  const [beforeLevel, setBeforeLevel] = React.useState<number | null>(null);
  const [afterLevel, setAfterLevel] = React.useState<number | null>(null);
  const [chosenActions, setChosenActions] = React.useState<string[]>([]);
  const [stepsStageDone, setStepsStageDone] = React.useState(false);
  const [skippedSteps, setSkippedSteps] = React.useState(false);
  const [readyForKarya, setReadyForKarya] = React.useState(false);
  const [savedSession, setSavedSession] =
    React.useState<InterventionSession | null>(null);

  const templatesQuery = useInterventionTemplates(selectedTrigger, beforeLevel);

  const activeTemplate: InterventionTemplateWithSource | null =
    React.useMemo(() => {
      if (!selectedTrigger) return null;
      const fromApi = templatesQuery.data?.find(
        (item) => item.triggerCode === selectedTrigger,
      );
      if (fromApi) {
        return { ...fromApi, isFallback: false };
      }
      if (templatesQuery.isError || templatesQuery.isPending) {
        return getStaticFallbackTemplate(selectedTrigger, beforeLevel);
      }
      return getStaticFallbackTemplate(selectedTrigger, beforeLevel);
    }, [
      selectedTrigger,
      beforeLevel,
      templatesQuery.data,
      templatesQuery.isError,
      templatesQuery.isPending,
    ]);

  const highDistressThreshold = activeTemplate?.highDistressThreshold ?? 8;
  const computedHighDistress = computeHighDistress({
    beforeLevel,
    afterLevel,
    threshold: highDistressThreshold,
  });
  const effectiveHighDistress =
    savedSession?.highDistress ??
    (afterLevel !== null
      ? computedHighDistress
      : Boolean(activeTemplate?.highDistress || computedHighDistress));
  const effectiveReadyForKarya = effectiveHighDistress ? false : readyForKarya;

  const activeReferral = React.useMemo(() => {
    if (savedSession?.crisisReferral) {
      return savedSession.crisisReferral;
    }
    if (activeTemplate && activeTemplate.highDistress === effectiveHighDistress) {
      return activeTemplate.crisisReferral;
    }
    return buildStaticCrisisReferral(effectiveHighDistress);
  }, [activeTemplate, effectiveHighDistress, savedSession]);

  const profileQuery = useJedaProfile(session.userId);
  const hasUserRole = Boolean(profileQuery.data?.roles.includes("USER"));
  const canQueryUserResources = Boolean(
    session.status === "masuk" &&
      session.userId &&
      hasUserRole &&
      !profileQuery.isError,
  );

  const consentsQuery = useActiveConsents(
    session.userId,
    canQueryUserResources,
    { redirectOnUnauthorized: false },
  );
  const optionalVersionsQuery = useOptionalConsentVersions(
    session.userId,
    canQueryUserResources,
  );
  const hasRequiredConsents = Boolean(
    consentsQuery.data?.some(
      (item) => item.purpose === "terms" && item.revokedAt === null,
    ) &&
      consentsQuery.data?.some(
        (item) => item.purpose === "privacy" && item.revokedAt === null,
      ),
  );
  const canQuerySessions = Boolean(
    canQueryUserResources &&
      profileQuery.data?.status === "ACTIVE" &&
      profileQuery.data?.adultConfirmed &&
      hasRequiredConsents,
  );
  const sessionsQuery = useInterventionSessions(
    session.userId,
    canQuerySessions,
  );

  const handleSelectTrigger = (trigger: InterventionTrigger) => {
    setSelectedTrigger(trigger);
    setChosenActions([]);
    setStepsStageDone(false);
    setSkippedSteps(false);
    setAfterLevel(null);
    setReadyForKarya(false);
    setSavedSession(null);
  };

  const handleToggleAction = (stepId: string) => {
    setChosenActions((prev) =>
      prev.includes(stepId)
        ? prev.filter((item) => item !== stepId)
        : [...prev, stepId],
    );
  };

  const updateUrgeLevel = (kind: "before" | "after", nextLevel: number | null) => {
    const nextBefore = kind === "before" ? nextLevel : beforeLevel;
    const nextAfter = kind === "after" ? nextLevel : afterLevel;
    if (kind === "before") {
      setBeforeLevel(nextLevel);
    } else {
      setAfterLevel(nextLevel);
    }
    setSavedSession(null);
    if (
      computeHighDistress({
        beforeLevel: nextBefore,
        afterLevel: nextAfter,
        threshold: highDistressThreshold,
      })
    ) {
      setReadyForKarya(false);
    }
  };

  const showKaryaLink =
    !effectiveHighDistress &&
    (savedSession ? savedSession.showKaryaOption : effectiveReadyForKarya);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">Akses publik · tanpa login</Badge>
          {selectedTrigger && templatesQuery.isError ? (
            <Badge variant="outline">
              <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mode luring statis aktif</span>
            </Badge>
          ) : selectedTrigger && templatesQuery.isSuccess && !activeTemplate?.isFallback ? (
            <Badge variant="outline">Terhubung ke panduan server</Badge>
          ) : (
            <Badge variant="outline">Siap luring · panduan bantu diri</Badge>
          )}
        </div>

        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Jeda Sejenak
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Pilih kondisi yang paling terasa sekarang untuk mendapatkan langkah
          singkat dan kanal bantuan. Tidak ada hitung mundur wajib dan sesi tamu
          tidak pernah disimpan ke server.
        </p>
      </header>

      {effectiveHighDistress ? (
        <div className="lg:hidden">
          <CrisisReferralCard referral={activeReferral} announce />
        </div>
      ) : null}

      <div className="grid min-w-0 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-8">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="outline">Langkah 1 · Pemicu &amp; intensitas</Badge>
                {!selectedTrigger ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-auto min-h-11 whitespace-normal text-left"
                    onClick={() => handleSelectTrigger("OTHER")}
                  >
                    Butuh langkah cepat langsung
                  </Button>
                ) : null}
              </div>
              <CardTitle className="text-lg">
                Apa yang paling memicu dorongan saat ini?
              </CardTitle>
              <CardDescription>
                Pilih satu pemicu yang paling dekat. Kamu tetap bisa mengganti
                pilihan kapan saja.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              <div
                role="group"
                aria-label="Pilihan pemicu Jeda"
                className="grid gap-3 sm:grid-cols-2"
              >
                {INTERVENTION_TRIGGER_OPTIONS.map((option) => {
                  const selected = selectedTrigger === option.code;
                  return (
                    <button
                      key={option.code}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleSelectTrigger(option.code)}
                      className={cn(
                        "flex min-h-11 flex-col items-start gap-1 rounded-lg border p-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        selected
                          ? "border-primary bg-secondary text-foreground"
                          : "border-border bg-card text-foreground hover:bg-accent",
                      )}
                    >
                      <span className="text-sm font-medium">{option.label}</span>
                      <span className="text-xs leading-relaxed text-muted-foreground">
                        {option.description}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-border pt-5">
                <UrgeLevelPicker
                  idPrefix="jeda-before"
                  legend="Seberapa kuat dorongannya saat ini? (opsional)"
                  hint="Boleh dilewati. Jika terasa berat (8–10), rujukan bantuan darurat akan langsung ditampilkan di prioritas utama."
                  value={beforeLevel}
                  onChange={(nextLevel) => updateUrgeLevel("before", nextLevel)}
                  highThreshold={highDistressThreshold}
                />
              </div>
            </CardContent>
          </Card>

          {selectedTrigger && activeTemplate ? (
            <Card>
              <CardHeader className="gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="outline">
                    Langkah 2 · Panduan {getTriggerMeta(selectedTrigger).label}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    Versi {activeTemplate.version}
                    {activeTemplate.isFallback && templatesQuery.isPending
                      ? " · menyinkronkan API..."
                      : activeTemplate.isFallback
                        ? " · cadangan statis"
                        : " · template API"}
                  </span>
                </div>
                <CardTitle className="text-lg">{activeTemplate.title}</CardTitle>
                <CardDescription>
                  Pilih tindakan yang sanggup kamu lakukan sekarang, atau lewati
                  langkah ini untuk langsung melihat opsi dukungan.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-5">
                {templatesQuery.isError ? (
                  <Alert variant="muted">
                    <WifiOff className="mb-1 h-4 w-4" aria-hidden="true" />
                    <AlertTitle>Koneksi API tidak tersedia</AlertTitle>
                    <AlertDescription>
                      Panduan tetap ditampilkan dari cadangan statis tersimpan di
                      halaman ini supaya kamu tetap terbantu tanpa menunggu server.
                    </AlertDescription>
                  </Alert>
                ) : null}

                <ul className="flex flex-col gap-3">
                  {activeTemplate.steps.map((step, index) => {
                    const checked = chosenActions.includes(step.stepId);
                    const checkboxId = `jeda-step-${step.stepId}`;
                    return (
                      <li key={step.stepId}>
                        <label
                          htmlFor={checkboxId}
                          className={cn(
                            "flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors",
                            checked
                              ? "border-primary bg-secondary/70"
                              : "border-border bg-card hover:bg-accent/60",
                          )}
                        >
                          <Checkbox
                            id={checkboxId}
                            checked={checked}
                            onChange={() => handleToggleAction(step.stepId)}
                          />
                          <div className="flex flex-col gap-1">
                            <span className="text-sm font-medium text-foreground">
                              {index + 1}. {step.title}
                            </span>
                            <span className="text-xs leading-relaxed text-muted-foreground">
                              {step.description}
                            </span>
                          </div>
                        </label>
                      </li>
                    );
                  })}
                </ul>

                <div className="flex flex-wrap gap-3">
                  <Button
                    type="button"
                    className="h-auto min-h-11 whitespace-normal text-left"
                    onClick={() => {
                      setSkippedSteps(false);
                      setStepsStageDone(true);
                    }}
                  >
                    <span>Lanjut ke dukungan &amp; evaluasi</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-auto min-h-11 whitespace-normal text-left"
                    onClick={() => {
                      setSkippedSteps(true);
                      setStepsStageDone(true);
                    }}
                  >
                    Lewati langkah &amp; langsung lihat bantuan
                  </Button>
                </div>

                <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <div className="space-y-1">
                    <p>{activeTemplate.disclaimer}</p>
                    <p>
                      Status tinjauan:{" "}
                      {activeTemplate.clinicalReviewed
                        ? "Telah ditinjau profesional."
                        : "Materi bantu diri dasar (belum melalui tinjauan klinis formal)."}{" "}
                      · Sumber:{" "}
                      <a
                        href={activeTemplate.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        Sumber referensi resmi
                      </a>
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : null}

          {selectedTrigger && activeTemplate && stepsStageDone ? (
            <Card>
              <CardHeader className="gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {skippedSteps
                        ? "Langkah dilewati — dukungan tetap terbuka"
                        : "Langkah selesai · pilih dukungan lanjutan"}
                    </span>
                  </Badge>
                </div>
                <CardTitle className="text-lg">
                  Dukungan &amp; evaluasi singkat
                </CardTitle>
                <CardDescription>
                  Kamu boleh memilih salah satu tautan dukungan di bawah atau
                  mengakhiri Jeda di sini.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-6">
                <div className="flex flex-col gap-3">
                  <h2 className="text-sm font-medium text-foreground">
                    Pilihan dukungan yang relevan
                  </h2>
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {activeTemplate.supportOptions.map((option) => {
                      const needsLogin = optionRequiresLogin(option.route);
                      return (
                        <li key={`${option.code}-${option.route}`}>
                          <Link
                            href={option.route}
                            className="flex min-h-11 h-full flex-col justify-between gap-2 rounded-lg border border-border bg-card p-3.5 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-medium text-foreground">
                                {option.label}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              {needsLogin ? (
                                <Badge variant="outline">Perlu login</Badge>
                              ) : (
                                <Badge variant="secondary">Akses publik</Badge>
                              )}
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                                <span>Buka</span>
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </span>
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="border-t border-border pt-5">
                  <UrgeLevelPicker
                    idPrefix="jeda-after"
                    legend="Intensitas dorongan setelah Jeda (opsional)"
                    hint="Boleh dilewati. Membantu refleksi pribadi apakah dorongan sudah mulai turun."
                    value={afterLevel}
                    onChange={(nextLevel) => updateUrgeLevel("after", nextLevel)}
                    highThreshold={highDistressThreshold}
                  />
                </div>

                {!effectiveHighDistress ? (
                  <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/30 p-4">
                    <label
                      htmlFor="jeda-ready-karya"
                      className="flex min-h-11 cursor-pointer items-start gap-3"
                    >
                      <Checkbox
                        id="jeda-ready-karya"
                        checked={effectiveReadyForKarya}
                        onChange={(event) => setReadyForKarya(event.target.checked)}
                      />
                      <span className="flex flex-col gap-0.5">
                        <span className="text-sm font-medium text-foreground">
                          Saya merasa cukup tenang untuk melihat peluang Karya
                        </span>
                        <span className="text-xs text-muted-foreground">
                          Opsional saja. Karya tidak pernah ditawarkan saat
                          dorongan masih tinggi.
                        </span>
                      </span>
                    </label>

                    {showKaryaLink ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">
                            Jika ingin beralih ke aktivitas produktif sah:
                          </span>
                          {session.status !== "masuk" ? (
                            <Badge variant="outline">Perlu login</Badge>
                          ) : null}
                        </div>
                        <Button asChild size="sm" variant="outline" className="min-h-11">
                          <Link href="/karya">Lihat daftar Karya</Link>
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <Alert variant="destructive">
                    <AlertTitle>Utamakan jeda dan bantuan saat dorongan berat</AlertTitle>
                    <AlertDescription>
                      Opsi Karya tidak ditampilkan saat intensitas tinggi ({"≥ "}
                      {highDistressThreshold}) agar kamu tidak terbebani tugas.
                      Gunakan kanal bantuan resmi di halaman ini.
                    </AlertDescription>
                  </Alert>
                )}

                <JedaSavePanel
                  sessionStatus={session.status}
                  userId={session.userId}
                  profile={profileQuery.data ?? null}
                  profileLoading={profileQuery.isLoading}
                  profileError={profileQuery.error}
                  consents={consentsQuery.data}
                  consentsLoading={consentsQuery.isLoading}
                  consentsError={consentsQuery.error}
                  optionalVersions={optionalVersionsQuery.data}
                  templateId={activeTemplate.id}
                  isFallbackTemplate={activeTemplate.isFallback}
                  triggerCode={selectedTrigger}
                  beforeLevel={beforeLevel}
                  afterLevel={afterLevel}
                  chosenActions={chosenActions}
                  skippedSteps={skippedSteps}
                  readyForKarya={effectiveReadyForKarya}
                  highDistress={effectiveHighDistress}
                  onSaved={setSavedSession}
                />
              </CardContent>
            </Card>
          ) : null}

          {canQuerySessions ? (
            <JedaSessionHistory
              sessions={sessionsQuery.data ?? []}
              isLoading={sessionsQuery.isLoading}
              isError={sessionsQuery.isError}
            />
          ) : null}
        </div>

        <aside aria-label="Rujukan bantuan resmi" className="flex min-w-0 flex-col gap-4 lg:col-span-4 lg:sticky lg:top-24">
          <div className={cn(effectiveHighDistress ? "hidden lg:block" : "block")}>
            <CrisisReferralCard referral={activeReferral} />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Ingin membaca atau kembali?</CardTitle>
              <CardDescription>
                Kamu juga dapat membuka materi pengenalan atau kembali ke beranda.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button asChild variant="outline" className="min-h-11">
                <Link href="/edukasi">Kenali Judol</Link>
              </Button>
              <Button asChild variant="outline" className="min-h-11">
                <Link href="/skrining">Skrining Anonim</Link>
              </Button>
              <Button asChild variant="ghost" className="min-h-11">
                <Link href="/">Beranda</Link>
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
