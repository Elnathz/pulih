"use client";

import * as React from "react";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldMessage } from "@/components/ui/field-message";
import { Select } from "@/components/ui/select";
import {
  MODERATION_REASONS,
  formatDateTimeId,
  type ModerationReasonCode,
} from "./constants";
import {
  moderationErrorMessage,
  useCommunityWriteFlag,
  useUpdateCommunityWriteFlag,
} from "./moderation-api";

const FLAG_REASONS = MODERATION_REASONS.filter((reason) =>
  ["MODERATOR_ON_DUTY", "NO_MODERATOR_AVAILABLE", "OTHER"].includes(reason.value),
);

interface FlagPanelProps {
  userId: string | null;
}

/**
 * Community write kill switch (`PUT /moderation/feature-flags/community-write`,
 * PRD FR-02.2, TDD 5.4). Default is off; enabling still leaves every new post
 * `PENDING` until a moderator approves it.
 */
export function FlagPanel({ userId }: FlagPanelProps) {
  const flag = useCommunityWriteFlag(userId);
  const update = useUpdateCommunityWriteFlag(userId);
  const [open, setOpen] = React.useState(false);
  const [reasonCode, setReasonCode] =
    React.useState<ModerationReasonCode>("MODERATOR_ON_DUTY");
  const [notice, setNotice] = React.useState<string | null>(null);

  if (flag.isLoading) {
    return <LoadingState label="Memuat status fitur tulis..." rows={2} />;
  }

  if (flag.isError) {
    return (
      <ErrorState
        title="Status fitur tulis gagal dimuat"
        description={moderationErrorMessage(flag.error)}
        onRetry={() => void flag.refetch()}
      />
    );
  }

  const enabled = flag.data?.enabled ?? false;
  const nextEnabled = !enabled;

  return (
    <section className="flex flex-col gap-4" aria-label="Izin tulis Ruang Cerita">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-foreground">
          Fitur tulis Ruang Cerita
        </h2>
        <p className="text-sm text-muted-foreground">
          Saat dimatikan, semua pengguna hanya bisa membaca. Menyalakan fitur
          tulis tidak membuat kiriman langsung tayang: setiap kiriman tetap
          menunggu persetujuan moderator.
        </p>
      </div>

      {notice ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-secondary p-4 text-sm text-secondary-foreground"
          role="status"
        >
          <span>{notice}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-11"
            onClick={() => setNotice(null)}
          >
            Tutup
          </Button>
        </div>
      ) : null}

      <div className="flex flex-col gap-3.5 rounded-2xl border border-border/65 bg-card p-5 shadow-[0_12px_26px_-14px_rgba(24,71,53,0.14)]">
        <div className="flex flex-wrap items-center gap-2">
          {enabled ? (
            <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
          ) : (
            <ShieldAlert className="h-5 w-5 text-warm-cta" aria-hidden="true" />
          )}
          <Badge variant={enabled ? "default" : "secondary"} className="rounded-full">
            {enabled ? "Tulis dibuka" : "Mode baca-saja"}
          </Badge>
          {flag.data ? (
            <span className="ml-auto text-xs text-muted-foreground">
              Diperbarui {formatDateTimeId(flag.data.updatedAt)}
            </span>
          ) : null}
        </div>

        <p className="text-sm text-muted-foreground">
          {enabled
            ? "Pengguna bisa mengirim kiriman dan komentar baru. Konten tetap masuk antrean moderasi."
            : "Pengguna tidak bisa mengirim kiriman atau komentar. Kiriman yang sudah tayang tetap bisa dibaca."}
        </p>

        <div>
          <Button
            type="button"
            variant={enabled ? "outline" : "default"}
            className={
              enabled
                ? "min-h-11 rounded-xl border-warm-cta/45 bg-warm-cta/10 font-semibold text-warm-cta hover:bg-warm-cta/15 hover:text-warm-cta"
                : "min-h-11 rounded-xl font-semibold"
            }
            disabled={update.isPending}
            onClick={() => {
              update.reset();
              setReasonCode(
                enabled ? "NO_MODERATOR_AVAILABLE" : "MODERATOR_ON_DUTY",
              );
              setOpen(true);
            }}
          >
            {enabled ? "Matikan fitur tulis" : "Buka fitur tulis"}
          </Button>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <div className="flex flex-col gap-1">
            <DialogTitle>
              {nextEnabled ? "Buka fitur tulis?" : "Matikan fitur tulis?"}
            </DialogTitle>
            <DialogDescription>
              {nextEnabled
                ? "Pastikan ada moderator yang berjaga. Kiriman baru tetap menunggu persetujuan."
                : "Semua pengguna akan langsung masuk mode baca-saja. Kiriman yang sudah tayang tetap terlihat."}
            </DialogDescription>
          </div>

          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              update.mutate(
                { enabled: nextEnabled, reasonCode },
                {
                  onSuccess: () => {
                    setOpen(false);
                    setNotice(
                      nextEnabled
                        ? "Fitur tulis dibuka. Kiriman baru tetap masuk antrean moderasi."
                        : "Fitur tulis dimatikan. Ruang Cerita sekarang baca-saja.",
                    );
                  },
                },
              );
            }}
          >
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="flag-reason"
                className="text-sm font-medium text-foreground"
              >
                Alasan
              </label>
              <Select
                id="flag-reason"
                value={reasonCode}
                onChange={(event) =>
                  setReasonCode(event.target.value as ModerationReasonCode)
                }
              >
                {FLAG_REASONS.map((reason) => (
                  <option key={reason.value} value={reason.value}>
                    {reason.label}
                  </option>
                ))}
              </Select>
            </div>

            {update.isError ? (
              <FieldMessage invalid role="alert">
                {moderationErrorMessage(update.error)}
              </FieldMessage>
            ) : null}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                onClick={() => setOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="default"
                className={
                  nextEnabled
                    ? "min-h-11 rounded-xl font-semibold"
                    : "min-h-11 rounded-xl bg-warm-cta font-semibold text-white hover:bg-warm-cta/90"
                }
                disabled={update.isPending}
              >
                {update.isPending
                  ? "Menyimpan..."
                  : nextEnabled
                    ? "Buka fitur tulis"
                    : "Matikan fitur tulis"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
