"use client";

import * as React from "react";
import { Scale } from "lucide-react";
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
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTimeId, formatIdr } from "@/lib/format";
import { partnerOrganizationName } from "@/features/karya/constants";
import { adminErrorMessage, useAdminDisputes, useResolveDispute } from "./admin-api";
import {
  DISPUTE_RESOLUTION_MAX_LENGTH,
  DISPUTE_RESOLUTION_MIN_LENGTH,
  DISPUTE_STATUS_OPTIONS,
  DISPUTE_TARGET_OPTIONS,
  assignmentStatusLabel,
  disputeStatusLabel,
  type AdminDispute,
  type DisputeTargetStatus,
} from "./constants";

/**
 * Assignment disputes (`GET /admin/disputes`, `POST /admin/disputes/:id/resolve`,
 * WBS 3.4.2). Resolution never releases payment by itself; it only moves the
 * assignment status. Payment still needs the worker's confirmation.
 */
export function DisputePanel({ userId }: { userId: string | null }) {
  const [status, setStatus] = React.useState("OPEN");
  const [target, setTarget] = React.useState<AdminDispute | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const disputes = useAdminDisputes(userId, status);
  const resolve = useResolveDispute(userId);

  const items = React.useMemo(
    () => disputes.data?.pages.flatMap((page) => page.items) ?? [],
    [disputes.data],
  );

  return (
    <section className="flex flex-col gap-4" aria-label="Sengketa pekerjaan">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-display text-base font-bold text-foreground sm:text-lg">
            Sengketa penugasan
          </h2>
          <p className="text-xs text-muted-foreground">
            Selesaikan sengketa dengan alasan tertulis. Keputusan tercatat di audit log.
          </p>
        </div>

        <div className="flex w-full flex-col gap-1 sm:w-52">
          <label htmlFor="dispute-status" className="text-xs font-medium text-muted-foreground">
            Status
          </label>
          <Select
            id="dispute-status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            {DISPUTE_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {notice ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/25 bg-secondary px-4 py-3 text-sm text-secondary-foreground"
          role="status"
        >
          <span>{notice}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-10"
            onClick={() => setNotice(null)}
          >
            Tutup
          </Button>
        </div>
      ) : null}

      {disputes.isLoading ? (
        <LoadingState label="Memuat sengketa..." rows={2} />
      ) : disputes.isError ? (
        <ErrorState
          title="Daftar sengketa gagal dimuat"
          description={adminErrorMessage(disputes.error)}
          onRetry={() => void disputes.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Scale className="h-5 w-5" aria-hidden="true" />}
          title="Tidak ada sengketa"
          description="Belum ada sengketa dengan status ini."
        />
      ) : (
        <ul className="flex list-none flex-col gap-3">
          {items.map((dispute) => (
            <li key={dispute.id}>
              <article className="flex flex-col gap-2.5 rounded-2xl border border-border/65 bg-card p-4 shadow-[0_12px_26px_-14px_rgba(24,71,53,0.14)] sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-base font-bold text-foreground">
                    {dispute.jobTitle}
                  </span>
                  <Badge variant="outline" className="rounded-full text-[11px]">
                    {disputeStatusLabel(dispute.status)}
                  </Badge>
                  <Badge variant="secondary" className="tabular-nums-idr rounded-full text-[11px]">
                    {formatIdr(dispute.rewardSnapshot)}
                  </Badge>
                  {dispute.demoOnlySnapshot ? (
                    <Badge variant="secondary" className="rounded-full text-[11px]">
                      Tanpa pembayaran nyata
                    </Badge>
                  ) : null}
                  <span className="ml-auto text-xs text-muted-foreground">
                    {formatDateTimeId(dispute.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Pekerja {dispute.workerUsername} · mitra{" "}
                  {partnerOrganizationName({
                    displayName: dispute.partnerDisplayName,
                    demoOnly: dispute.demoOnlySnapshot,
                  })}
                </p>
                <p className="text-sm text-foreground">{dispute.reason}</p>
                <p className="text-xs text-muted-foreground">
                  Status sebelumnya: {assignmentStatusLabel(dispute.previousStatus)} · dibuka oleh{" "}
                  {dispute.openedByUsername}
                </p>
                {dispute.resolution ? (
                  <p className="rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
                    Penyelesaian: {dispute.resolution}
                  </p>
                ) : null}
                {dispute.status === "OPEN" ? (
                  <div className="border-t border-border pt-3">
                    <Button
                      type="button"
                      size="sm"
                      className="min-h-11"
                      onClick={() => {
                        resolve.reset();
                        setTarget(dispute);
                      }}
                    >
                      Selesaikan sengketa
                    </Button>
                  </div>
                ) : null}
              </article>
            </li>
          ))}
        </ul>
      )}

      {disputes.hasNextPage ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full"
          disabled={disputes.isFetchingNextPage}
          onClick={() => void disputes.fetchNextPage()}
        >
          {disputes.isFetchingNextPage ? "Memuat..." : "Muat sengketa lain"}
        </Button>
      ) : null}

      <ResolveDisputeDialog
        key={`dispute-${target?.id ?? "none"}`}
        dispute={target}
        onClose={() => setTarget(null)}
        submitting={resolve.isPending}
        errorMessage={resolve.isError ? adminErrorMessage(resolve.error) : null}
        onSubmit={(input) => {
          if (!target) return;
          resolve.mutate(
            { disputeId: target.id, ...input },
            {
              onSuccess: () => {
                setTarget(null);
                setNotice("Sengketa diselesaikan dan tercatat di audit log.");
              },
            },
          );
        }}
      />
    </section>
  );
}

interface ResolveDisputeDialogProps {
  dispute: AdminDispute | null;
  onClose: () => void;
  submitting: boolean;
  errorMessage: string | null;
  onSubmit: (input: {
    targetStatus: DisputeTargetStatus;
    resolution: string;
  }) => void;
}

function ResolveDisputeDialog({
  dispute,
  onClose,
  submitting,
  errorMessage,
  onSubmit,
}: ResolveDisputeDialogProps) {
  const [targetStatus, setTargetStatus] =
    React.useState<DisputeTargetStatus>("PREVIOUS");
  const [resolution, setResolution] = React.useState("");
  const [showError, setShowError] = React.useState(false);

  const trimmed = resolution.trim();
  const valid =
    trimmed.length >= DISPUTE_RESOLUTION_MIN_LENGTH &&
    trimmed.length <= DISPUTE_RESOLUTION_MAX_LENGTH;

  return (
    <Dialog
      open={Boolean(dispute)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <div className="flex flex-col gap-1">
          <DialogTitle>Selesaikan sengketa</DialogTitle>
          <DialogDescription>
            {dispute
              ? `${dispute.jobTitle} · ${dispute.workerUsername} dan ${dispute.partnerDisplayName}.`
              : "Pilih penyelesaian sengketa ini."}
          </DialogDescription>
        </div>

        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (!valid) {
              setShowError(true);
              return;
            }
            onSubmit({ targetStatus, resolution: trimmed });
          }}
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="dispute-target" className="text-sm font-medium text-foreground">
              Status setelah sengketa
            </label>
            <Select
              id="dispute-target"
              value={targetStatus}
              onChange={(event) =>
                setTargetStatus(event.target.value as DisputeTargetStatus)
              }
            >
              {DISPUTE_TARGET_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="dispute-resolution" className="text-sm font-medium text-foreground">
              Penyelesaian
            </label>
            <Textarea
              id="dispute-resolution"
              rows={5}
              value={resolution}
              maxLength={DISPUTE_RESOLUTION_MAX_LENGTH + 100}
              aria-invalid={showError || undefined}
              aria-describedby="dispute-resolution-help"
              onChange={(event) => {
                setResolution(event.target.value);
                if (event.target.value.trim().length >= DISPUTE_RESOLUTION_MIN_LENGTH) {
                  setShowError(false);
                }
              }}
            />
            <FieldMessage id="dispute-resolution-help" invalid={showError}>
              {showError
                ? `Penyelesaian ${DISPUTE_RESOLUTION_MIN_LENGTH} sampai ${DISPUTE_RESOLUTION_MAX_LENGTH} karakter.`
                : `${trimmed.length}/${DISPUTE_RESOLUTION_MAX_LENGTH} karakter. Jangan salin bukti pembayaran atau data kesehatan.`}
            </FieldMessage>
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
              onClick={onClose}
            >
              Batal
            </Button>
            <Button
              type="submit"
              className="min-h-11"
              disabled={submitting || !valid}
            >
              {submitting ? "Menyimpan..." : "Selesaikan"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}