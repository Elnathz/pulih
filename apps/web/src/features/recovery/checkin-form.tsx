"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, CheckCircle2, CircleDot, HeartHandshake, Minus } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { UrgeLevelPicker } from "@/components/shared/urge-level-picker";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldMessage } from "@/components/ui/field-message";
import { Textarea } from "@/components/ui/textarea";
import { ApiClientError } from "@/lib/api/client";
import { safeErrorMessage } from "@/lib/api/error-copy";
import { formatDateId } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  CHECKIN_TRIGGER_OPTIONS,
  GAMBLING_STATUS_OPTIONS,
  HIGH_URGE_THRESHOLD,
  type CheckinEntry,
  type CheckinSaveResponse,
  type CheckinTrigger,
  type PutCheckinPayload,
} from "./constants";
import { useSaveCheckinMutation } from "./recovery-api";
import { checkinFormSchema, type CheckinFormValues } from "./schema";

const CONCISE_STATUS_CAPTION: Record<"NO" | "YES" | "SKIP", string> = {
  NO: "Hari ini tanpa taruhan.",
  YES: "Dicatat jujur, pencapaian aman.",
  SKIP: "Tercatat tanpa hitung bebas judi.",
};

const TRIGGER_COL_SPAN: Record<CheckinTrigger, string> = {
  MONEY_STRESS: "sm:col-span-6",
  STRESS: "sm:col-span-6",
  BOREDOM: "sm:col-span-4",
  PEER_INVITATION: "sm:col-span-5",
  OTHER: "sm:col-span-3",
};

interface CheckinFormProps {
  userId: string | null;
  selectedDate: string;
  localToday: string;
  existingEntry: CheckinEntry | null;
  savedNoticeRevision?: number | null;
  conflictNotice?: string | null;
  onSaved?: (saved: CheckinSaveResponse) => void;
  onConflict?: (message: string) => void;
}

function describeSaveError(error: unknown): string {
  if (!(error instanceof ApiClientError)) {
    return "Check-in gagal disimpan. Periksa koneksi lalu coba lagi.";
  }
  if (error.status === 409) {
    return "Catatan untuk tanggal ini baru berubah di tempat lain. Data terbaru sudah dimuat — periksa kembali lalu simpan ulang.";
  }
  if (error.status === 422) {
    return "Hanya tanggal hari ini sampai 7 hari terakhir yang dapat diisi atau dikoreksi.";
  }
  if (error.status === 403) {
    return "Check-in belum diizinkan untuk akun ini. Pastikan profil aktif dan persetujuan dasar sudah selesai.";
  }
  if (error.status === 429) {
    return "Terlalu banyak percobaan simpan berturut-turut. Tunggu sejenak sebelum mencoba lagi.";
  }
  return safeErrorMessage(error);
}

/**
 * Daily check-in and 7-day correction form (`Deliverable 2.4.1`).
 * Uses a parent `key` bound to `(selectedDate, existingEntry?.revision)` so
 * form defaults reset deterministically without `useEffect` `setState`.
 */
export function CheckinForm({
  userId,
  selectedDate,
  localToday,
  existingEntry,
  savedNoticeRevision = null,
  conflictNotice = null,
  onSaved,
  onConflict,
}: CheckinFormProps) {
  const revision = existingEntry?.revision ?? 0;
  const saveMutation = useSaveCheckinMutation(userId);
  const [localSavedRevision, setLocalSavedRevision] = React.useState<
    number | null
  >(null);
  const [pendingIdempotency, setPendingIdempotency] = React.useState<{
    signature: string;
    key: string;
  } | null>(null);

  const form = useForm<CheckinFormValues>({
    resolver: zodResolver(checkinFormSchema),
    defaultValues: {
      gamblingStatus: existingEntry?.gamblingStatus ?? "NO",
      urgeLevel: existingEntry?.urgeLevel ?? null,
      triggers: existingEntry?.triggers ?? [],
      note: existingEntry?.note ?? "",
    },
  });

  const watchedStatus = useWatch({
    control: form.control,
    name: "gamblingStatus",
  });
  const watchedUrge = useWatch({
    control: form.control,
    name: "urgeLevel",
  });
  const watchedTriggers = useWatch({
    control: form.control,
    name: "triggers",
  });
  const watchedNote = useWatch({
    control: form.control,
    name: "note",
  });

  const needsSupportBanner =
    watchedStatus === "YES" ||
    (watchedUrge !== null && watchedUrge >= HIGH_URGE_THRESHOLD);

  const toggleTrigger = (code: CheckinTrigger) => {
    const current = form.getValues("triggers");
    if (current.includes(code)) {
      form.setValue(
        "triggers",
        current.filter((item) => item !== code),
        { shouldDirty: true, shouldValidate: true },
      );
      return;
    }
    if (current.length >= 5) return;
    form.setValue("triggers", [...current, code], {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const handleSubmit = form.handleSubmit((values) => {
    const normalizedTriggers = [...values.triggers].sort();
    const trimmedNote = values.note.trim();
    const payload: PutCheckinPayload = {
      gamblingStatus: values.gamblingStatus,
      urgeLevel: values.urgeLevel,
      triggers: normalizedTriggers,
      note: trimmedNote.length > 0 ? trimmedNote : null,
      revision,
    };

    const signature = JSON.stringify([selectedDate, payload]);
    const idempotencyKey =
      pendingIdempotency && pendingIdempotency.signature === signature
        ? pendingIdempotency.key
        : crypto.randomUUID();
    setPendingIdempotency({ signature, key: idempotencyKey });
    setLocalSavedRevision(null);

    saveMutation.mutate(
      { localDate: selectedDate, payload, idempotencyKey },
      {
        onSuccess: (saved) => {
          setPendingIdempotency(null);
          setLocalSavedRevision(saved.revision);
          onSaved?.(saved);
        },
        onError: (error) => {
          if (error instanceof ApiClientError && error.status === 409) {
            setPendingIdempotency(null);
            onConflict?.(describeSaveError(error));
          }
        },
      },
    );
  });

  const isToday = selectedDate === localToday;

  return (
    <Card
      id="nyala-checkin-form"
      style={{ "--dash-delay": "90ms" } as React.CSSProperties}
      className="dash-card-enter rounded-2xl border-border/65 bg-card shadow-[0_14px_32px_-12px_rgba(24,71,53,0.16),0_4px_12px_-3px_rgba(24,71,53,0.07)] transition-[border-color,box-shadow] duration-200 hover:border-primary/30"
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="sr-only">
              {existingEntry
                ? `Koreksi · revisi ${revision}`
                : isToday
                  ? "Check-in hari ini"
                  : `Isi tanggal terlewat · ${formatDateId(selectedDate)}`}
            </span>
            <CardTitle className="font-display text-lg font-bold tracking-tight sm:text-xl">
              {isToday
                ? "Bagaimana kondisimu pada hari ini?"
                : `Bagaimana kondisimu pada ${formatDateId(selectedDate)}?`}
            </CardTitle>
            <CardDescription className="max-w-md leading-relaxed">
              Catatan ini hanya untuk refleksi pribadimu. Koreksi tersedia hingga
              7 hari terakhir.
            </CardDescription>
          </div>

          <Image
            src="/illustrations/nyala-checkin-journal.jpg"
            alt=""
            width={480}
            height={360}
            aria-hidden="true"
            className="hidden h-auto w-24 shrink-0 select-none object-contain sm:block lg:w-28"
          />
        </div>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <fieldset className="flex flex-col gap-2.5">
            <legend className="text-sm font-semibold text-foreground">
              Status kondisi hari ini
            </legend>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {GAMBLING_STATUS_OPTIONS.map((option) => {
                const selected = watchedStatus === option.value;
                const isNo = option.value === "NO";
                const isYes = option.value === "YES";
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      form.setValue("gamblingStatus", option.value, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                    className={cn(
                      "flex min-h-11 flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition-[transform,background-color,border-color,color,box-shadow] duration-150 hover:-translate-y-0.5 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      selected
                        ? isYes
                          ? "border-warm-cta bg-warm-cta text-warm-cta-foreground shadow-[0_12px_24px_-12px_rgba(142,74,31,0.55)]"
                          : isNo
                            ? "border-primary bg-primary text-primary-foreground shadow-[0_12px_24px_-12px_rgba(24,71,53,0.5)]"
                            : "border-foreground/30 bg-muted text-foreground shadow-[0_8px_18px_-12px_rgba(24,71,53,0.22)]"
                        : "border-border/75 bg-background/65 text-foreground hover:border-primary/35 hover:bg-card",
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "flex size-6 shrink-0 items-center justify-center rounded-full",
                          selected
                            ? isNo
                              ? "bg-primary-foreground/15 text-primary-foreground"
                              : isYes
                                ? "bg-warm-cta-foreground/15 text-warm-cta-foreground"
                                : "bg-foreground/10 text-foreground"
                            : isNo
                              ? "bg-secondary text-primary"
                              : isYes
                                ? "bg-warm-cta/12 text-warm-cta"
                                : "bg-muted text-muted-foreground",
                        )}
                      >
                        {isNo ? (
                          <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                        ) : isYes ? (
                          <CircleDot className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </span>
                      <span className="text-sm font-semibold">{option.label}</span>
                    </div>
                    <span
                      className={cn(
                        "text-xs leading-snug",
                        selected
                          ? isNo
                            ? "text-primary-foreground/85"
                            : isYes
                              ? "text-warm-cta-foreground/85"
                              : "text-muted-foreground"
                          : "text-muted-foreground",
                      )}
                    >
                      {CONCISE_STATUS_CAPTION[option.value]}
                    </span>
                  </button>
                );
              })}
            </div>
            {form.formState.errors.gamblingStatus?.message ? (
              <FieldMessage id="checkin-status-error" invalid>
                {form.formState.errors.gamblingStatus.message}
              </FieldMessage>
            ) : null}
          </fieldset>

          {needsSupportBanner ? (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 border-y border-border/55 py-2.5 text-xs"
            >
              <span className="inline-flex min-w-0 items-center gap-1.5 text-muted-foreground">
                <HeartHandshake
                  className="h-3.5 w-3.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>
                  {watchedStatus === "YES"
                    ? "Bantuan tenang tersedia kapan saja."
                    : "Dorongan terasa tinggi. Ambil jeda singkat jika perlu."}
                </span>
              </span>
              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <Link
                  href="/jeda"
                  className="font-semibold text-primary underline decoration-primary/45 underline-offset-4 transition-colors hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Buka Jeda sekarang
                </Link>
                <Link
                  href="/bantuan"
                  className="font-medium text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Lihat Rujukan Resmi
                </Link>
              </div>
            </div>
          ) : null}

          <UrgeLevelPicker
            idPrefix="nyala-urge"
            legend="Intensitas dorongan pada tanggal ini (opsional)"
            hint="Boleh dilewati jika tidak ingin mencatat skala dorongan."
            value={watchedUrge}
            onChange={(nextValue) =>
              form.setValue("urgeLevel", nextValue, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            highThreshold={HIGH_URGE_THRESHOLD}
          />

          <fieldset className="flex flex-col gap-2.5">
            <legend className="text-sm font-semibold text-foreground">
              Pemicu yang terasa (opsional, maks. 5)
            </legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              {CHECKIN_TRIGGER_OPTIONS.map((item) => {
                const checked = watchedTriggers.includes(item.code);
                const checkboxId = `nyala-trigger-${item.code}`;
                return (
                  <label
                    key={item.code}
                    htmlFor={checkboxId}
                    className={cn(
                      "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 active:scale-[0.985]",
                      TRIGGER_COL_SPAN[item.code],
                      checked
                        ? "border-primary bg-secondary text-primary shadow-[0_4px_12px_-6px_rgba(24,71,53,0.28)]"
                        : "border-border/75 bg-background/65 text-foreground/85 hover:border-primary/35 hover:bg-card hover:text-foreground",
                    )}
                  >
                    <Checkbox
                      id={checkboxId}
                      checked={checked}
                      onChange={() => toggleTrigger(item.code)}
                      className="size-4 shrink-0 rounded-sm"
                    />
                    <span className="leading-snug">{item.label}</span>
                  </label>
                );
              })}
            </div>
            {form.formState.errors.triggers?.message ? (
              <FieldMessage id="checkin-triggers-error" invalid>
                {form.formState.errors.triggers.message}
              </FieldMessage>
            ) : null}
          </fieldset>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="nyala-note"
                className="text-sm font-semibold text-foreground"
              >
                Catatan pribadi (opsional)
              </label>
              <span className="tabular-nums-idr text-xs text-muted-foreground">
                {watchedNote.length}/1000
              </span>
            </div>
            <Textarea
              id="nyala-note"
              rows={2}
              maxLength={1000}
              placeholder="Tulis catatan singkat kondisi atau hal yang membantumu hari ini..."
              aria-describedby={
                form.formState.errors.note ? "nyala-note-error" : undefined
              }
              aria-invalid={Boolean(form.formState.errors.note)}
              className="rounded-xl border-border/70 bg-background/70 transition-colors focus-visible:bg-card"
              {...form.register("note")}
            />
            {form.formState.errors.note?.message ? (
              <FieldMessage id="nyala-note-error" invalid>
                {form.formState.errors.note.message}
              </FieldMessage>
            ) : null}
          </div>

          {(() => {
            const shownError = saveMutation.isError
              ? describeSaveError(saveMutation.error)
              : conflictNotice;
            if (!shownError) return null;
            return (
              <Alert variant="destructive">
                <AlertTitle>Gagal menyimpan check-in</AlertTitle>
                <AlertDescription>{shownError}</AlertDescription>
              </Alert>
            );
          })()}

          {(() => {
            const shownSavedRevision = localSavedRevision ?? savedNoticeRevision;
            if (shownSavedRevision === null || saveMutation.isError) return null;
            return (
              <Alert role="status">
                <CheckCircle2 className="mb-1 h-4 w-4 text-primary" aria-hidden="true" />
                <AlertTitle>Check-in tersimpan</AlertTitle>
                <AlertDescription>
                  Catatan tanggal {formatDateId(selectedDate)} berhasil disimpan
                  (revisi {shownSavedRevision}).
                </AlertDescription>
              </Alert>
            );
          })()}

          <div className="flex justify-end pt-1">
            <Button
              type="submit"
              className="min-h-11 w-full rounded-xl px-6 font-semibold shadow-[var(--control-shadow)] sm:w-auto"
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending
                ? "Menyimpan..."
                : existingEntry
                  ? "Simpan koreksi"
                  : "Simpan check-in"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
