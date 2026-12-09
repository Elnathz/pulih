"use client";

import * as React from "react";
import { Ban, ExternalLink, Flag } from "lucide-react";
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
import { FormField } from "@/components/ui/form-field";
import { FieldMessage } from "@/components/ui/field-message";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ApiClientError } from "@/lib/api/client";
import {
  ALLOWED_REPORT_TRANSITIONS,
  FORWARDING_CHANNELS,
  OFFICIAL_REFERENCE_MAX_LENGTH,
  REPORT_STATUS_LABELS,
  type GamblingReportChannel,
  type GamblingReportStatus,
  type ModerationGamblingReport,
} from "./constants";
import {
  reportingErrorMessage,
  useModerationReportQueue,
  useTransitionReport,
} from "./reporting-api";

type ReasonCode =
  | "INCOMPLETE_DETAILS"
  | "READY_FOR_OFFICIAL_CHANNEL"
  | "FORWARDED_WITH_REFERENCE"
  | "EXTERNAL_STATUS_RECEIVED"
  | "OTHER";

/** Statuses the API requires an official reference for (`reporting.service.ts`). */
const OFFICIAL_PROOF_STATUSES = new Set<GamblingReportStatus>([
  "FORWARDED",
  "EXTERNAL_UPDATE",
]);

const REASON_BY_STATUS: Record<GamblingReportStatus, ReasonCode> = {
  SUBMITTED: "OTHER",
  UNDER_REVIEW: "OTHER",
  NEEDS_INFO: "INCOMPLETE_DETAILS",
  READY_TO_REPORT: "READY_FOR_OFFICIAL_CHANNEL",
  FORWARDED: "FORWARDED_WITH_REFERENCE",
  EXTERNAL_UPDATE: "EXTERNAL_STATUS_RECEIVED",
  REJECTED: "OTHER",
};

interface ReportQueuePanelProps {
  userId: string | null;
}

/**
 * Gambling report queue for moderators (`GET /moderation/gambling-reports`,
 * `POST /moderation/gambling-reports/:id/transition`). Only `safeSummary` is
 * shown: the raw target stays encrypted server-side.
 */
export function ReportQueuePanel({ userId }: ReportQueuePanelProps) {
  const queue = useModerationReportQueue(userId, "ALL");
  const transition = useTransitionReport(userId);
  const [target, setTarget] = React.useState<ModerationGamblingReport | null>(
    null,
  );
  const [notice, setNotice] = React.useState<string | null>(null);

  const items = React.useMemo(
    () => queue.data?.pages.flatMap((page) => page.items) ?? [],
    [queue.data],
  );

  function save(input: {
    reportId: string;
    toStatus: GamblingReportStatus;
    reasonCode: ReasonCode;
    forwardingChannel?: GamblingReportChannel;
    officialReference?: string;
  }) {
    if (!target) return;
    const needsProof = OFFICIAL_PROOF_STATUSES.has(input.toStatus);
    transition.mutate(
      {
        reportId: input.reportId,
        input: {
          revision: target.revision,
          toStatus: input.toStatus,
          reasonCode: input.reasonCode,
          forwardingChannel: needsProof
            ? (input.forwardingChannel ??
              target.forwardingChannel ??
              target.officialChannel.code)
            : undefined,
          officialReference: needsProof ? input.officialReference : undefined,
        },
      },
      {
        onSuccess: () => {
          setTarget(null);
          setNotice("Status laporan diperbarui.");
        },
        onError: (error) => {
          void queue.refetch();
          setNotice(
            error instanceof ApiClientError && error.status === 409
              ? "Laporan sudah diubah moderator lain. Antrean dimuat ulang, coba lagi."
              : reportingErrorMessage(error),
          );
        },
      },
    );
  }

  return (
    <section className="flex flex-col gap-4" aria-label="Antrean laporan judol">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-foreground">Laporan judol</h2>
        <p className="text-sm text-muted-foreground">
          Tinjau laporan yang masuk, tandai siap diteruskan, lalu catat nomor
          referensi dari kanal resmi.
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

      {queue.isLoading ? (
        <LoadingState label="Memuat laporan judol..." rows={3} />
      ) : queue.isError ? (
        <ErrorState
          title="Laporan judol gagal dimuat"
          description={reportingErrorMessage(queue.error)}
          onRetry={() => void queue.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Flag className="h-5 w-5" aria-hidden="true" />}
          title="Belum ada laporan"
          description="Tidak ada laporan judol yang menunggu tinjauan saat ini."
        />
      ) : (
        <ul className="flex list-none flex-col gap-3">
          {items.map((item) => (
            <ReportCard
              key={item.id}
              report={item}
              onOpen={() => {
                transition.reset();
                setTarget(item);
              }}
            />
          ))}
        </ul>
      )}

      {queue.hasNextPage ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full"
          disabled={queue.isFetchingNextPage}
          onClick={() => void queue.fetchNextPage()}
        >
          {queue.isFetchingNextPage ? "Memuat..." : "Muat laporan lain"}
        </Button>
      ) : null}

      <TransitionDialog
        key={`${target?.id ?? "none"}-${target?.revision ?? 0}`}
        report={target}
        busy={transition.isPending}
        onClose={() => setTarget(null)}
        onSubmit={save}
      />
    </section>
  );
}

function ReportCard({
  report,
  onOpen,
}: {
  report: ModerationGamblingReport;
  onOpen: () => void;
}) {
  const isTerminal = ALLOWED_REPORT_TRANSITIONS[report.status].length === 0;

  return (
    <li className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">
          {REPORT_STATUS_LABELS[report.status]}
        </Badge>
        <span className="text-sm font-medium text-foreground">
          {report.platform}
        </span>
        {report.duplicateCount > 0 ? (
          <span className="text-xs text-muted-foreground">
            {report.duplicateCount} laporan serupa
          </span>
        ) : null}
      </div>

      <p className="break-words text-sm text-muted-foreground">
        {report.targetDisplay}
      </p>
      <p className="break-words text-sm text-foreground">{report.safeSummary}</p>

      {report.isOwnReport ? (
        <p className="flex items-center gap-2 rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
          <Ban className="h-4 w-4 shrink-0" aria-hidden="true" />
          Ini laporanmu sendiri. Moderator lain yang harus menindaklanjuti.
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          disabled={report.isOwnReport || isTerminal}
          onClick={onOpen}
        >
          Tindak lanjuti
        </Button>
        <a
          href={report.officialChannel.url}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex min-h-11 items-center gap-1 rounded-sm text-sm text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {report.officialChannel.name}
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>
        {isTerminal ? (
          <span className="text-xs text-muted-foreground">
            Status akhir, tidak perlu tindak lanjut lagi.
          </span>
        ) : null}
      </div>
    </li>
  );
}

interface TransitionDialogProps {
  report: ModerationGamblingReport | null;
  busy: boolean;
  onClose: () => void;
  onSubmit: (input: {
    reportId: string;
    toStatus: GamblingReportStatus;
    reasonCode: ReasonCode;
    forwardingChannel?: GamblingReportChannel;
    officialReference?: string;
  }) => void;
}

/**
 * Shows only legal next transitions from `report.status` (`ALLOWED_REPORT_TRANSITIONS`).
 */
function TransitionDialog({
  report,
  busy,
  onClose,
  onSubmit,
}: TransitionDialogProps) {
  const allowedNext = report ? ALLOWED_REPORT_TRANSITIONS[report.status] : [];
  const [toStatus, setToStatus] = React.useState<GamblingReportStatus>(
    allowedNext[0] ?? report?.status ?? "UNDER_REVIEW",
  );
  const [channel, setChannel] = React.useState<GamblingReportChannel>(
    report?.forwardingChannel ?? report?.officialChannel.code ?? "ADUAN_KONTEN",
  );
  const [reference, setReference] = React.useState("");

  if (!report || allowedNext.length === 0) return null;

  const needsProof = OFFICIAL_PROOF_STATUSES.has(toStatus);
  const referenceTooShort = needsProof && reference.trim().length < 3;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogTitle>Tindak lanjuti laporan</DialogTitle>
        <DialogDescription className="break-words">
          {report.safeSummary}
        </DialogDescription>

        <div className="flex flex-col gap-4">
          <FormField id="report-next-status" label="Status berikutnya">
            <Select
              id="report-next-status"
              value={toStatus}
              onChange={(event) =>
                setToStatus(event.target.value as GamblingReportStatus)
              }
            >
              {allowedNext.map((status) => (
                <option key={status} value={status}>
                  {REPORT_STATUS_LABELS[status]}
                </option>
              ))}
            </Select>
          </FormField>

          {needsProof ? (
            <FormField id="report-forwarding-channel" label="Kanal penerusan">
              <Select
                id="report-forwarding-channel"
                value={channel}
                onChange={(event) =>
                  setChannel(event.target.value as GamblingReportChannel)
                }
              >
                {FORWARDING_CHANNELS.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </FormField>
          ) : null}

          <FormField
            id="report-official-reference"
            label="Nomor referensi resmi"
            hint="Wajib saat diteruskan atau menerima pembaruan dari kanal resmi."
          >
            <Input
              id="report-official-reference"
              value={reference}
              maxLength={OFFICIAL_REFERENCE_MAX_LENGTH}
              onChange={(event) => setReference(event.target.value)}
            />
          </FormField>

          {referenceTooShort ? (
            <FieldMessage>Isi nomor referensi resmi dulu.</FieldMessage>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              className="min-h-11"
              onClick={onClose}
            >
              Batal
            </Button>
            <Button
              type="button"
              className="min-h-11"
              disabled={busy || referenceTooShort}
              onClick={() =>
                onSubmit({
                  reportId: report.id,
                  toStatus,
                  reasonCode: REASON_BY_STATUS[toStatus],
                  forwardingChannel: needsProof ? channel : undefined,
                  officialReference: reference,
                })
              }
            >
              Simpan perubahan
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}