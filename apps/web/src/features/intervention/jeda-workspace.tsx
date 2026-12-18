"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, ChevronDown, Smartphone } from "lucide-react";
import { animate, motion, useReducedMotion } from "motion/react";
import { SoftDisclosure } from "@/components/shared/soft-entrance";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useActiveConsents } from "@/features/auth/consent-api";
import { useSession } from "@/features/auth/use-session";
import { JedaBreathingStage } from "@/features/public/jeda-breathing-stage";
import { cn } from "@/lib/utils";
import {
  INTERVENTION_TRIGGER_OPTIONS,
  buildStaticCrisisReferral,
  computeHighDistress,
  getStaticFallbackTemplate,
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

const firstStep = getStaticFallbackTemplate("OTHER", null).steps[0];
const jedaStages = [
  { id: "breathing", label: "Napas" },
  { id: "trigger", label: "Pemicu" },
  { id: "guide", label: "Panduan" },
  { id: "support", label: "Dukungan" },
] as const;
type JedaStage = typeof jedaStages[number]["id"];

function JedaIntensity({ value, children }: { value: number | null; children: React.ReactNode }) {
  return (
    <SoftDisclosure
      className="group border-y border-border"
      contentClassName="pb-4"
      summary={(
        <summary className="flex min-h-12 cursor-pointer list-none flex-wrap items-center justify-between gap-2 rounded-sm py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
          <span>Cek dorongan (opsional)</span>
          <span className="flex items-center gap-3 text-muted-foreground">
            {value !== null ? <span>{value}/10</span> : null}
            <ChevronDown size={17} aria-hidden="true" className="group-open:rotate-180 motion-safe:transition-transform" />
          </span>
        </summary>
      )}
    >
      {children}
    </SoftDisclosure>
  );
}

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

  const [stage, setStage] = React.useState<JedaStage>("breathing");
  const reduceMotion = useReducedMotion();
  const progressIndicatorId = React.useId();
  const previousStage = React.useRef<JedaStage>("breathing");
  const [selectedTrigger, setSelectedTrigger] =
    React.useState<InterventionTrigger | null>(null);
  const [attemptId, setAttemptId] = React.useState(0);
  const [beforeLevel, setBeforeLevel] = React.useState<number | null>(null);
  const [afterLevel, setAfterLevel] = React.useState<number | null>(null);
  const [chosenActions, setChosenActions] = React.useState<string[]>([]);
  const [skippedSteps, setSkippedSteps] = React.useState(false);
  const [readyForKarya, setReadyForKarya] = React.useState(false);
  const [lastSavedSession, setSavedSession] =
    React.useState<InterventionSession | null>(null);
  const progress = React.useRef<HTMLOListElement>(null);
  const breathingHeading = React.useRef<HTMLHeadingElement>(null);
  const triggerHeading = React.useRef<HTMLHeadingElement>(null);
  const guideHeading = React.useRef<HTMLHeadingElement>(null);
  const supportHeading = React.useRef<HTMLHeadingElement>(null);
  const beforeHelp = React.useRef<HTMLAnchorElement>(null);
  const afterHelp = React.useRef<HTMLAnchorElement>(null);

  React.useEffect(() => {
    if (previousStage.current === stage) return;

    const advancing = jedaStages.findIndex(({ id }) => id === stage) >
      jedaStages.findIndex(({ id }) => id === previousStage.current);
    previousStage.current = stage;
    const headings = {
      breathing: breathingHeading,
      trigger: triggerHeading,
      guide: guideHeading,
      support: supportHeading,
    };
    const heading = headings[stage].current;
    if (!heading) return;

    heading.focus({ preventScroll: true });
    const bounds = heading.getBoundingClientRect();
    const top = progress.current?.getBoundingClientRect().top ?? bounds.top;
    if (top < 80 || bounds.bottom > window.innerHeight) {
      progress.current?.scrollIntoView?.({ block: "start", behavior: "instant" });
    }

    const panel = heading.closest("section");
    if (reduceMotion || !panel?.getClientRects().length) return;

    const animation = animate(
      panel,
      { opacity: [0.45, 1], x: [advancing ? 20 : -20, 0] },
      { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
    );
    return () => animation.cancel();
  }, [reduceMotion, stage]);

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
  const savedSession =
    lastSavedSession?.beforeLevel === beforeLevel && lastSavedSession.afterLevel === afterLevel
      ? lastSavedSession
      : null;
  const effectiveHighDistress =
    savedSession?.highDistress ??
    (afterLevel !== null
      ? computedHighDistress
      : Boolean(activeTemplate?.highDistress || computedHighDistress));
  const effectiveReadyForKarya = effectiveHighDistress ? false : readyForKarya;

  React.useEffect(() => {
    if (beforeLevel === null || beforeLevel < highDistressThreshold) return;

    beforeHelp.current?.scrollIntoView?.({ block: "nearest", behavior: "instant" });
  }, [beforeLevel, highDistressThreshold]);

  React.useEffect(() => {
    if (afterLevel !== null && afterLevel >= highDistressThreshold) {
      afterHelp.current?.scrollIntoView?.({ block: "nearest", behavior: "instant" });
    }
  }, [afterLevel, highDistressThreshold]);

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

  const resetAttempt = (trigger: InterventionTrigger | null) => {
    setSelectedTrigger(trigger);
    setAttemptId((previous) => previous + 1);
    setChosenActions([]);
    setSkippedSteps(false);
    setBeforeLevel(null);
    setAfterLevel(null);
    setReadyForKarya(false);
    setSavedSession(null);
  };

  const startGuide = (trigger: InterventionTrigger) => {
    if (selectedTrigger !== trigger) resetAttempt(trigger);
    setStage("guide");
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
  const priorityHelp = effectiveHighDistress ? (
    <Alert role="note" variant="destructive">
      <AlertTitle>Bantuan saat dorongan terasa berat</AlertTitle>
      <AlertDescription>
        <Link href="/bantuan" className="inline-flex min-h-11 items-center underline underline-offset-4">
          Lihat kanal bantuan resmi
        </Link>
      </AlertDescription>
    </Alert>
  ) : null;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 sm:gap-8">
      <header className="relative isolate -mt-10 space-y-4 bg-primary py-6 text-primary-foreground before:absolute before:inset-y-0 before:left-1/2 before:-z-10 before:w-screen before:-translate-x-1/2 before:bg-primary sm:-mt-12 sm:py-8">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <h1 className="text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
            Jeda dulu
          </h1>
          <Link
            href="/bantuan"
            className="inline-flex min-h-11 items-center rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-foreground"
          >
            Cari bantuan
          </Link>
        </div>
        <p className="max-w-[60ch] text-base leading-relaxed text-primary-foreground/90 sm:text-lg">
          Panduan singkat saat dorongan berjudi muncul. Kamu bisa atur napas dulu atau langsung pilih pemicu untuk melihat langkah yang sesuai. Mulai tanpa akun.
        </p>
        <section aria-labelledby="langkah-pertama" className="flex items-start gap-3 border-t border-primary-foreground/30 pt-4 sm:gap-4">
          <Smartphone size={20} aria-hidden="true" className="mt-0.5 shrink-0" />
          <div className="space-y-1.5">
            <h2 id="langkah-pertama" className="text-lg leading-snug font-semibold sm:text-xl">
              {firstStep.title}
            </h2>
            <p className="max-w-[52ch] text-base leading-relaxed text-primary-foreground/90">{firstStep.description}</p>
          </div>
        </section>
      </header>

      <div className="flex min-w-0 flex-col gap-6 sm:gap-8">
        <ol ref={progress} aria-label="Tahap Jeda" className="grid scroll-mt-24 grid-cols-4 gap-2 sm:gap-4">
          {jedaStages.map(({ id, label }) => (
            <li
              key={id}
              aria-current={stage === id ? "step" : undefined}
              className={cn(
                "relative border-t-4 border-border pt-2 text-sm",
                stage === id ? "font-semibold text-primary" : "text-muted-foreground",
              )}
            >
              {stage === id ? (
                <motion.span
                  aria-hidden="true"
                  layoutId={reduceMotion ? undefined : progressIndicatorId}
                  className="absolute inset-x-0 -top-1 h-1 bg-primary"
                  transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                />
              ) : null}
              {label}
            </li>
          ))}
        </ol>
        <div className="flex min-w-0 flex-col gap-6">
          {stage === "breathing" ? (
            <JedaBreathingStage headingRef={breathingHeading} onContinue={() => setStage("trigger")} />
          ) : null}

          {stage === "guide" && activeTemplate ? (
            <section aria-labelledby="langkah-jeda" className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <h2 ref={guideHeading} id="langkah-jeda" tabIndex={-1} className="rounded-sm text-2xl font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                  Coba langkah ini
                </h2>
                <Button type="button" variant="link" className="px-0 text-primary underline" onClick={() => setStage("trigger")}>
                  <ArrowLeft size={16} aria-hidden="true" />
                  Kembali ke pilihan pemicu
                </Button>
              </div>
              {priorityHelp}
              {templatesQuery.isError ? (
                <p role="status" className="text-sm text-muted-foreground">
                  Panduan tetap tersedia saat koneksi terganggu.
                </p>
              ) : null}

              <ul className="divide-y divide-border">
                {activeTemplate.steps.map((step) => {
                  const checked = chosenActions.includes(step.stepId);
                  const checkboxId = `jeda-step-${step.stepId}`;
                  return (
                    <li key={step.stepId}>
                      <label
                        htmlFor={checkboxId}
                        className="flex min-h-11 cursor-pointer items-start justify-between gap-4 rounded-sm py-4 has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-ring sm:gap-8 sm:py-5"
                      >
                        <span className="flex max-w-[58ch] flex-col gap-1">
                          <span className="text-base font-semibold text-foreground sm:text-lg">
                            {step.title}
                          </span>
                          <span className="text-sm leading-relaxed text-muted-foreground">
                            {step.description}
                          </span>
                        </span>
                        <span className="relative mt-0.5 grid size-6 shrink-0 place-items-center rounded-sm border border-input">
                          <Checkbox
                            id={checkboxId}
                            checked={checked}
                            onChange={() => handleToggleAction(step.stepId)}
                            className="absolute inset-0 m-0 size-full opacity-0"
                          />
                          {checked ? (
                            <motion.span
                              aria-hidden="true"
                              initial={reduceMotion ? false : { scale: 0.72, opacity: 0.5 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{ duration: 0.18, ease: "easeOut" }}
                              className="pointer-events-none grid size-full place-items-center rounded-[inherit] bg-primary text-primary-foreground"
                            >
                              <Check size={16} strokeWidth={2.5} />
                            </motion.span>
                          ) : null}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>

              <JedaIntensity value={beforeLevel}>
                <UrgeLevelPicker
                  idPrefix="jeda-before"
                  legend="Seberapa kuat dorongannya saat ini? (opsional)"
                  hint="Jika dorongan terasa berat, kami tampilkan rujukan bantuan lebih dulu."
                  value={beforeLevel}
                  onChange={(nextLevel) => updateUrgeLevel("before", nextLevel)}
                  highThreshold={highDistressThreshold}
                />
              </JedaIntensity>
              <div aria-live="polite" className="empty:hidden">
                {effectiveHighDistress ? (
                  <Button asChild variant="outline">
                    <Link ref={beforeHelp} href="/bantuan">Cari bantuan sekarang</Link>
                  </Button>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  className="h-auto min-h-11 whitespace-normal bg-warm-cta text-left text-warm-cta-foreground hover:bg-warm-cta/90 motion-reduce:transition-none motion-reduce:active:scale-100"
                  onClick={() => {
                    setSkippedSteps(false);
                    setStage("support");
                  }}
                >
                  Lihat pilihan bantuan
                </Button>
                <Button
                  type="button"
                  variant="link"
                  className="h-auto min-h-11 whitespace-normal text-left underline"
                  onClick={() => {
                    setSkippedSteps(true);
                    setStage("support");
                  }}
                >
                  Lewati ke bantuan
                </Button>
              </div>

              <details className="text-sm leading-relaxed text-muted-foreground">
                <summary className="min-h-11 cursor-pointer content-center rounded-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                  Tentang panduan ini
                </summary>
                <div className="max-w-prose space-y-1 pb-1">
                  <p>{activeTemplate.disclaimer}</p>
                  <p>
                    {activeTemplate.clinicalReviewed
                      ? "Telah ditinjau profesional."
                      : "Panduan bantu diri ini belum ditinjau secara klinis."}{" "}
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
              </details>
            </section>
          ) : null}

          {selectedTrigger && activeTemplate ? (
            <section
              key={attemptId}
              aria-labelledby="dukungan-jeda"
              hidden={stage !== "support"}
              className={cn(stage === "support" && "flex flex-col gap-6")}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 ref={supportHeading} id="dukungan-jeda" tabIndex={-1} className="scroll-mt-24 rounded-sm text-2xl font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                  Dukungan dan refleksi
                </h2>
                <Button type="button" variant="link" className="px-0 text-primary underline" onClick={() => setStage("guide")}>
                  <ArrowLeft size={16} aria-hidden="true" />
                  Kembali ke panduan
                </Button>
              </div>
              {stage === "support" ? (
                <CrisisReferralCard
                  referral={activeReferral}
                  announce={effectiveHighDistress}
                  className={effectiveHighDistress ? undefined : "border-transparent bg-secondary"}
                />
              ) : null}
              <ul className="divide-y divide-border">
                {activeTemplate.supportOptions.filter((option) => option.route !== activeReferral.helpRoute).map((option) => (
                  <li key={`${option.code}-${option.route}`}>
                    <Link
                      href={option.route}
                      className="flex min-h-11 items-center justify-between gap-3 rounded-sm py-3 text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <span>{option.label}</span>
                      <span className="flex shrink-0 items-center gap-2">
                        {optionRequiresLogin(option.route) ? <Badge variant="outline">Perlu login</Badge> : null}
                        <ArrowRight size={16} aria-hidden="true" className="text-primary" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>

              <JedaIntensity value={afterLevel}>
                <UrgeLevelPicker
                  idPrefix="jeda-after"
                  legend="Intensitas dorongan setelah Jeda (opsional)"
                  hint="Boleh dilewati. Membantu refleksi pribadi apakah dorongan sudah mulai turun."
                  value={afterLevel}
                  onChange={(nextLevel) => updateUrgeLevel("after", nextLevel)}
                  highThreshold={highDistressThreshold}
                />
              </JedaIntensity>
              <div aria-live="polite" className="empty:hidden">
                {effectiveHighDistress && afterLevel !== null ? (
                  <Button asChild variant="outline">
                    <Link ref={afterHelp} href="/bantuan">Cari bantuan sekarang</Link>
                  </Button>
                ) : null}
              </div>

              {!effectiveHighDistress ? (
                <div className="flex flex-col gap-3">
                  <label
                    htmlFor="jeda-ready-karya"
                    className="flex min-h-11 cursor-pointer items-start gap-3"
                  >
                    <Checkbox
                      id="jeda-ready-karya"
                      checked={effectiveReadyForKarya}
                      onChange={(event) => setReadyForKarya(event.target.checked)}
                    />
                    <span className="text-sm font-medium">
                      Saya merasa cukup tenang untuk melihat peluang Karya
                    </span>
                  </label>

                  {showKaryaLink ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                      <Button asChild size="sm" variant="outline" className="min-h-11">
                        <Link href="/karya">Lihat daftar Karya</Link>
                      </Button>
                      {session.status !== "masuk" ? (
                        <Badge variant="outline">Perlu login</Badge>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}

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
              <Button
                type="button"
                variant="link"
                className="self-start px-0 underline"
                onClick={() => {
                  resetAttempt(null);
                  setStage("breathing");
                }}
              >
                Mulai sesi baru
              </Button>
            </section>
          ) : null}

          {stage === "trigger" ? (
            <section aria-labelledby="pemicu-jeda" className="space-y-4">
              <h2
                ref={triggerHeading}
                id="pemicu-jeda"
                tabIndex={-1}
                className="rounded-sm text-2xl font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:text-3xl"
              >
                Apa yang memicu doronganmu?
              </h2>
              {priorityHelp}
              <ul aria-label="Pilihan pemicu Jeda" className="divide-y divide-border rounded-lg border border-border bg-card">
                {INTERVENTION_TRIGGER_OPTIONS.map((option) => (
                  <li key={option.code} className="first:rounded-t-lg last:rounded-b-lg">
                    <button
                      type="button"
                      className={cn(
                        "flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-[inherit] px-4 py-3 text-left font-medium focus-visible:relative focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-5",
                        selectedTrigger === option.code ? "bg-secondary text-primary" : "hover:bg-muted",
                      )}
                      onClick={() => startGuide(option.code)}
                    >
                      {option.label}
                      <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-primary" />
                    </button>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap justify-between gap-x-4">
                <Button type="button" variant="link" className="min-h-11 px-0 text-primary underline" onClick={() => setStage("breathing")}>
                  <ArrowLeft size={16} aria-hidden="true" />
                  Kembali ke latihan napas
                </Button>
                <Button type="button" variant="link" className="min-h-11 px-0 text-primary underline" onClick={() => startGuide("OTHER")}>
                  Lewati pemicu
                  <ArrowRight size={16} aria-hidden="true" />
                </Button>
              </div>
            </section>
          ) : null}

          {canQuerySessions ? (
            <JedaSessionHistory
              sessions={sessionsQuery.data ?? []}
              isLoading={sessionsQuery.isLoading}
              isError={sessionsQuery.isError}
            />
          ) : null}
        </div>

        <aside aria-label="Rujukan bantuan resmi" className="flex min-w-0 flex-col gap-2">
          {stage !== "support" ? (
            <CrisisReferralCard
              referral={activeReferral}
              announce={effectiveHighDistress}
              className={effectiveHighDistress ? undefined : "border-transparent bg-secondary"}
            />
          ) : null}

          <nav aria-label="Bacaan terkait Jeda" className="flex flex-wrap gap-x-2">
            <Button asChild variant="ghost" className="min-h-11">
              <Link href="/edukasi">Baca artikel</Link>
            </Button>
            <Button asChild variant="ghost" className="min-h-11">
              <Link href="/skrining">Refleksi anonim</Link>
            </Button>
          </nav>
        </aside>
      </div>
    </div>
  );
}
