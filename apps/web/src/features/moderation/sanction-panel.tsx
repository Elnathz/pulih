"use client";

import * as React from "react";
import { Gavel, ShieldOff } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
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
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  MODERATION_REASONS,
  SUSPEND_MAX_HOURS,
  formatDateTimeId,
  formatRemainingHours,
  isSanctionActive,
  reasonLabel,
  sanctionActionLabel,
  type ModerationReasonCode,
  type SanctionAction,
  type SanctionItem,
} from "./constants";
import {
  moderationErrorMessage,
  useCreateSanction,
  useRevokeSanction,
  useSanctions,
} from "./moderation-api";

const VIOLATION_REASONS = MODERATION_REASONS.filter((reason) =>
  [
    "PROMO_GAMBLING",
    "EXTERNAL_LINK_OR_CONTACT",
    "HARASSMENT",
    "SELF_HARM_CONCERN",
    "SPAM",
    "POLICY_VIOLATION",
    "OTHER",
  ].includes(reason.value),
);

const REVOKE_REASONS = MODERATION_REASONS.filter((reason) =>
  ["APPEAL_ACCEPTED", "OTHER"].includes(reason.value),
);

interface SanctionPanelProps {
  userId: string | null;
  initialTarget: { userId: string; username: string } | null;
}

/** Sanctions list plus issue/revoke flows (`/moderation/sanctions`, WBS 3.4.1). */
export function SanctionPanel({ userId, initialTarget }: SanctionPanelProps) {
  const [activeOnly, setActiveOnly] = React.useState(true);
  const [createOpen, setCreateOpen] = React.useState(Boolean(initialTarget));
  const [revokeItem, setRevokeItem] = React.useState<SanctionItem | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const sanctions = useSanctions(userId, activeOnly);
  const createSanction = useCreateSanction(userId);
  const revokeSanction = useRevokeSanction(userId);

  const items = React.useMemo(
    () => sanctions.data?.pages.flatMap((page) => page.items) ?? [],
    [sanctions.data],
  );

  return (
    <section className="flex flex-col gap-4" aria-label="Sanksi moderasi">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-foreground">Sanksi</h2>
        <p className="text-sm text-muted-foreground">
          Peringatan dan suspend hanya membatasi menulis di Ruang Cerita. Akses
          bantuan, Jeda, dan Karya tidak pernah dicabut.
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

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          className="min-h-11 gap-2"
          onClick={() => {
            createSanction.reset();
            setCreateOpen(true);
          }}
        >
          <Gavel className="h-4 w-4" aria-hidden="true" />
          Beri sanksi
        </Button>
        <Button
          type="button"
          size="sm"
          variant={activeOnly ? "default" : "outline"}
          className="min-h-11"
          aria-pressed={activeOnly}
          onClick={() => setActiveOnly((value) => !value)}
        >
          {activeOnly ? "Hanya yang aktif" : "Semua sanksi"}
        </Button>
      </div>

      {sanctions.isLoading ? (
        <LoadingState label="Memuat sanksi..." rows={2} />
      ) : sanctions.isError ? (
        <ErrorState
          title="Daftar sanksi gagal dimuat"
          description={moderationErrorMessage(sanctions.error)}
          onRetry={() => void sanctions.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<ShieldOff className="h-5 w-5" aria-hidden="true" />}
          title={activeOnly ? "Tidak ada sanksi aktif" : "Belum ada sanksi"}
          description="Sanksi diberikan dari antrean atau lewat tombol Beri sanksi."
        />
      ) : (
        <ul className="flex list-none flex-col gap-3">
          {items.map((sanction) => {
            const active = isSanctionActive(sanction);
            return (
              <li key={sanction.id}>
                <article className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={active ? "default" : "outline"}>
                      {sanctionActionLabel(sanction.action)}
                    </Badge>
                    <span className="text-sm font-medium text-foreground">
                      {sanction.username}
                    </span>
                    <Badge variant="secondary">
                      {active ? "Aktif" : sanction.revokedAt ? "Dicabut" : "Berakhir"}
                    </Badge>
                    <span className="ml-auto text-xs text-muted-foreground">
                      {formatDateTimeId(sanction.startsAt)}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Alasan: {reasonLabel(sanction.reasonCode)}
                    {sanction.endsAt
                      ? ` · berakhir ${formatDateTimeId(sanction.endsAt)} (${formatRemainingHours(sanction.endsAt)})`
                      : " · tanpa batas waktu"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    ID pengguna: <span className="font-mono">{sanction.userId}</span>
                  </p>
                  {active ? (
                    <div className="border-t border-border pt-3">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="min-h-11"
                        onClick={() => {
                          revokeSanction.reset();
                          setRevokeItem(sanction);
                        }}
                      >
                        Cabut sanksi
                      </Button>
                    </div>
                  ) : null}
                </article>
              </li>
            );
          })}
        </ul>
      )}

      {sanctions.hasNextPage ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full"
          disabled={sanctions.isFetchingNextPage}
          onClick={() => void sanctions.fetchNextPage()}
        >
          {sanctions.isFetchingNextPage ? "Memuat..." : "Muat sanksi lain"}
        </Button>
      ) : null}

      <CreateSanctionDialog
        key={`sanction-create-${createOpen ? "open" : "closed"}-${initialTarget?.userId ?? "manual"}`}
        open={createOpen}
        onOpenChange={setCreateOpen}
        initialTarget={initialTarget}
        submitting={createSanction.isPending}
        errorMessage={
          createSanction.isError
            ? moderationErrorMessage(createSanction.error)
            : null
        }
        onSubmit={(input) => {
          createSanction.mutate(input, {
            onSuccess: () => {
              setCreateOpen(false);
              setNotice("Sanksi diterbitkan dan tercatat di audit log.");
            },
          });
        }}
      />

      <RevokeSanctionDialog
        key={`sanction-revoke-${revokeItem?.id ?? "none"}`}
        open={Boolean(revokeItem)}
        onOpenChange={(open) => {
          if (!open) setRevokeItem(null);
        }}
        submitting={revokeSanction.isPending}
        errorMessage={
          revokeSanction.isError
            ? moderationErrorMessage(revokeSanction.error)
            : null
        }
        onSubmit={(reasonCode) => {
          if (!revokeItem) return;
          revokeSanction.mutate(
            { sanctionId: revokeItem.id, reasonCode },
            {
              onSuccess: () => {
                setRevokeItem(null);
                setNotice("Sanksi dicabut dan tercatat di audit log.");
              },
            },
          );
        }}
      />
    </section>
  );
}

interface CreateSanctionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTarget: { userId: string; username: string } | null;
  submitting: boolean;
  errorMessage: string | null;
  onSubmit: (input: {
    userId: string;
    action: SanctionAction;
    reasonCode: ModerationReasonCode;
    durationHours?: number;
  }) => void;
}

function CreateSanctionDialog({
  open,
  onOpenChange,
  initialTarget,
  submitting,
  errorMessage,
  onSubmit,
}: CreateSanctionDialogProps) {
  const [targetId, setTargetId] = React.useState(initialTarget?.userId ?? "");
  const [action, setAction] = React.useState<SanctionAction>("WARN");
  const [reasonCode, setReasonCode] = React.useState<ModerationReasonCode>(
    "POLICY_VIOLATION",
  );
  const [durationHours, setDurationHours] = React.useState("24");
  const [validation, setValidation] = React.useState<string | null>(null);

  const parsedHours = Number(durationHours);
  const hoursValid =
    Number.isInteger(parsedHours) &&
    parsedHours >= 1 &&
    parsedHours <= SUSPEND_MAX_HOURS;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <div className="flex flex-col gap-1">
          <DialogTitle>Beri sanksi</DialogTitle>
          <DialogDescription>
            {initialTarget
              ? `Untuk ${initialTarget.username}. Sanksi hanya membatasi menulis di Ruang Cerita.`
              : "Tempel ID pengguna dari antrean. Sanksi hanya membatasi menulis di Ruang Cerita."}
          </DialogDescription>
        </div>

        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const id = targetId.trim();
            if (!id) {
              setValidation("ID pengguna wajib diisi.");
              return;
            }
            if (action === "SUSPEND" && !hoursValid) {
              setValidation(
                `Durasi suspend harus bilangan bulat 1 sampai ${SUSPEND_MAX_HOURS} jam.`,
              );
              return;
            }
            setValidation(null);
            onSubmit({
              userId: id,
              action,
              reasonCode,
              ...(action === "SUSPEND" ? { durationHours: parsedHours } : {}),
            });
          }}
        >
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="sanction-user"
              className="text-sm font-medium text-foreground"
            >
              ID pengguna
            </label>
            <Input
              id="sanction-user"
              value={targetId}
              readOnly={Boolean(initialTarget)}
              aria-invalid={Boolean(validation && !targetId.trim()) || undefined}
              onChange={(event) => setTargetId(event.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="sanction-action"
              className="text-sm font-medium text-foreground"
            >
              Jenis sanksi
            </label>
            <Select
              id="sanction-action"
              value={action}
              onChange={(event) => setAction(event.target.value as SanctionAction)}
            >
              <option value="WARN">Peringatan</option>
              <option value="SUSPEND">Suspend menulis</option>
            </Select>
          </div>

          {action === "SUSPEND" ? (
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="sanction-hours"
                className="text-sm font-medium text-foreground"
              >
                Durasi (jam)
              </label>
              <Input
                id="sanction-hours"
                type="number"
                min={1}
                max={SUSPEND_MAX_HOURS}
                value={durationHours}
                aria-invalid={!hoursValid || undefined}
                onChange={(event) => setDurationHours(event.target.value)}
              />
              <FieldMessage invalid={!hoursValid}>
                Maksimal {SUSPEND_MAX_HOURS} jam (30 hari).
              </FieldMessage>
            </div>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="sanction-reason"
              className="text-sm font-medium text-foreground"
            >
              Alasan
            </label>
            <Select
              id="sanction-reason"
              value={reasonCode}
              onChange={(event) =>
                setReasonCode(event.target.value as ModerationReasonCode)
              }
            >
              {VIOLATION_REASONS.map((reason) => (
                <option key={reason.value} value={reason.value}>
                  {reason.label}
                </option>
              ))}
            </Select>
          </div>

          {validation ? (
            <FieldMessage invalid role="alert">
              {validation}
            </FieldMessage>
          ) : null}
          {errorMessage ? (
            <FieldMessage invalid role="alert">
              {errorMessage}
            </FieldMessage>
          ) : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button type="submit" className="min-h-11" disabled={submitting}>
              {submitting ? "Menyimpan..." : "Terbitkan sanksi"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface RevokeSanctionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  submitting: boolean;
  errorMessage: string | null;
  onSubmit: (reasonCode: ModerationReasonCode) => void;
}

function RevokeSanctionDialog({
  open,
  onOpenChange,
  submitting,
  errorMessage,
  onSubmit,
}: RevokeSanctionDialogProps) {
  const [reasonCode, setReasonCode] =
    React.useState<ModerationReasonCode>("APPEAL_ACCEPTED");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <div className="flex flex-col gap-1">
          <DialogTitle>Cabut sanksi</DialogTitle>
          <DialogDescription>
            Pencabutan langsung berlaku dan tercatat di audit log. Alasan wajib
            dipilih.
          </DialogDescription>
        </div>

        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit(reasonCode);
          }}
        >
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="revoke-reason"
              className="text-sm font-medium text-foreground"
            >
              Alasan
            </label>
            <Select
              id="revoke-reason"
              value={reasonCode}
              onChange={(event) =>
                setReasonCode(event.target.value as ModerationReasonCode)
              }
            >
              {REVOKE_REASONS.map((reason) => (
                <option key={reason.value} value={reason.value}>
                  {reason.label}
                </option>
              ))}
            </Select>
          </div>

          {errorMessage ? (
            <FieldMessage invalid role="alert">
              {errorMessage}
            </FieldMessage>
          ) : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button type="submit" className="min-h-11" disabled={submitting}>
              {submitting ? "Menyimpan..." : "Cabut sanksi"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}