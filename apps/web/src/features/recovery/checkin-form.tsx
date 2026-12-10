"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, HeartHandshake, Lock } from "lucide-react";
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
    <Card>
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
          Bagaimana kondisimu pada {formatDateId(selectedDate)}?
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
                      "flex min-h-11 flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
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
            {form.formState.errors.gamblingStatus?.message ? (
              <FieldMessage id="checkin-status-error" invalid>
                {form.formState.errors.gamblingStatus.message}
              </FieldMessage>
            ) : null}
          </fieldset>

          {needsSupportBanner ? (
            <Alert variant="muted" role="status">
              <HeartHandshake className="mb-1 h-4 w-4 text-primary" aria-hidden="true" />
              <AlertTitle>Bantuan tersedia dan pencapaianmu tetap aman</AlertTitle>
              <AlertDescription className="space-y-3">
                <span className="block">
                  {watchedStatus === "YES"
                    ? "Mencatat kekambuhan secara jujur adalah bagian dari pemulihan. Pencapaian milestone-mu tidak dicabut."
                    : "Dorongan terasa tinggi saat ini. Kamu bisa memberi jeda singkat atau menghubungi kanal bantuan resmi."}
                </span>
                <span className="flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="default" className="min-h-11">
                    <Link href="/jeda">Buka Jeda sekarang</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline" className="min-h-11">
                    <Link href="/bantuan">Lihat Rujukan Resmi</Link>
                  </Button>
                </span>
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="border-t border-border pt-5">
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

          <fieldset className="flex flex-col gap-3 border-t border-border pt-5">
            <legend className="text-sm font-medium text-foreground">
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
                      "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm transition-colors",
                      checked
                        ? "border-primary bg-secondary/70 font-medium text-foreground"
                        : "border-border bg-card text-foreground hover:bg-accent/60",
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

          <div className="flex flex-col gap-2 border-t border-border pt-5">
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
            <textarea
              id="nyala-note"
              rows={3}
              maxLength={1000}
              placeholder="Tulis catatan singkat kondisi atau hal yang membantumu hari ini..."
              aria-describedby="nyala-note-hint nyala-note-error"
              aria-invalid={Boolean(form.formState.errors.note)}
              {...form.register("note")}
              className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
              className="min-h-11"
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
