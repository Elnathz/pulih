"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, CheckCircle2, CircleDot, HeartHandshake, Lock, Minus } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { UrgeLevelPicker } from "@/components/shared/urge-level-picker";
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
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={existingEntry ? "outline" : "secondary"}>
            {existingEntry
              ? `Koreksi · revisi ${revision}`
              : isToday
                ? "Check-in hari ini"
                : "Isi tanggal terlewat"}
          </Badge>
          <span className="text-xs text-muted-foreground">
            Tanggal lokal: {formatDateId(selectedDate)}
          </span>
        </div>
        <CardTitle className="text-lg">
          {isToday
            ? "Bagaimana kondisimu pada hari ini?"
            : `Bagaimana kondisimu pada ${formatDateId(selectedDate)}?`}
        </CardTitle>
        <CardDescription>
          Catatan ini hanya untuk refleksi pribadimu. Koreksi tersedia hingga 7
          hari terakhir.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-6" noValidate>
          <fieldset className="flex flex-col gap-3">
            <legend className="text-sm font-medium text-foreground">
              Status kondisi hari ini
            </legend>
            <div className="grid gap-3 sm:grid-cols-3">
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
                      "flex min-h-11 flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition-[transform,background-color,border-color,box-shadow] duration-150 hover:-translate-y-0.5 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      selected
                        ? isYes
                          ? "border-warm-cta bg-card text-foreground ring-1 ring-warm-cta shadow-[0_10px_20px_-12px_rgba(142,74,31,0.35)]"
                          : isNo
                            ? "border-primary bg-secondary text-foreground ring-1 ring-primary shadow-[0_10px_20px_-12px_rgba(24,71,53,0.32)]"
                            : "border-foreground/40 bg-muted text-foreground ring-1 ring-foreground/25 shadow-[0_8px_18px_-12px_rgba(24,71,53,0.2)]"
                        : "border-border/80 bg-card text-foreground hover:border-primary/35 hover:bg-background",
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "flex size-6 shrink-0 items-center justify-center rounded-full",
                          isNo
                            ? selected
                              ? "bg-primary text-primary-foreground"
                              : "bg-secondary text-primary"
                            : isYes
                              ? selected
                                ? "bg-warm-cta text-warm-cta-foreground"
                                : "bg-muted text-warm-cta"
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
                    <span className="text-xs leading-relaxed text-muted-foreground">
                      {option.description}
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
              className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-primary/20 bg-secondary/65 px-3.5 py-2.5 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2 text-foreground">
                <HeartHandshake
                  className="h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span className="leading-snug">
                  {watchedStatus === "YES"
                    ? "Pencapaianmu tetap aman. Bantuan tenang tersedia kapan saja."
                    : "Dorongan terasa tinggi. Ambil jeda singkat atau akses bantuan resmi."}
                </span>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Link
                  href="/jeda"
                  className="inline-flex min-h-9 items-center rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Buka Jeda sekarang
                </Link>
                <Link
                  href="/bantuan"
                  className="inline-flex min-h-9 items-center rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Lihat Rujukan Resmi
                </Link>
              </div>
            </div>
          ) : null}

          <div className="border-t border-border/65 pt-5">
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
          </div>

          <div className="border-t border-border/65 pt-5">
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-1 text-sm font-medium text-foreground">
                Pemicu yang terasa (opsional, maks. 5)
              </legend>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {CHECKIN_TRIGGER_OPTIONS.map((item) => {
                  const checked = watchedTriggers.includes(item.code);
                  const checkboxId = `nyala-trigger-${item.code}`;
                  return (
                    <label
                      key={item.code}
                      htmlFor={checkboxId}
                      className={cn(
                        "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2 text-sm transition-[background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.99]",
                        checked
                          ? "border-primary bg-secondary font-medium text-foreground shadow-[0_6px_14px_-10px_rgba(24,71,53,0.25)]"
                          : "border-border/80 bg-background/60 text-foreground hover:border-primary/30 hover:bg-card",
                      )}
                    >
                      <Checkbox
                        id={checkboxId}
                        checked={checked}
                        onChange={() => toggleTrigger(item.code)}
                      />
                      <span>{item.label}</span>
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
          </div>

          <div className="flex flex-col gap-2 border-t border-border/65 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="nyala-note"
                className="text-sm font-medium text-foreground"
              >
                Catatan pribadi (opsional)
              </label>
              <span className="tabular-nums-idr text-xs text-muted-foreground">
                {watchedNote.length}/1000
              </span>
            </div>
            <Textarea
              id="nyala-note"
              rows={3}
              maxLength={1000}
              placeholder="Tulis catatan singkat kondisi atau hal yang membantumu hari ini..."
              aria-describedby="nyala-note-hint nyala-note-error"
              aria-invalid={Boolean(form.formState.errors.note)}
              {...form.register("note")}
            />
            <p
              id="nyala-note-hint"
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
            >
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Catatan dienkripsi privat di server; hanya akunmu yang dapat
                membacanya.
              </span>
            </p>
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

          <div className="flex flex-wrap items-center justify-end gap-3">
            <Button
              type="submit"
              className="min-h-11 rounded-xl px-5 font-semibold shadow-[var(--control-shadow)]"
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
