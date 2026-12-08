"use client";

import * as React from "react";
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
import {
  DECISION_NOTE_MAX_LENGTH,
  MODERATION_REASONS,
  contentStatusLabel,
  decisionOptionsFor,
  defaultReasonFor,
  type ModerationDecision,
  type ModerationReasonCode,
  type ModerationQueueItem,
} from "./constants";

interface DecisionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: ModerationQueueItem | null;
  submitting: boolean;
  errorMessage: string | null;
  onSubmit: (input: {
    decision: ModerationDecision;
    reasonCode: ModerationReasonCode;
    note?: string;
  }) => void;
}

/**
 * Approve/hold/reject/remove dialog. The decision list is derived from the
 * content status so a moderator never sends an impossible transition.
 */
export function DecisionDialog({
  open,
  onOpenChange,
  item,
  submitting,
  errorMessage,
  onSubmit,
}: DecisionDialogProps) {
  const contentStatus = item?.targetStatus ?? item?.status ?? "PENDING";
  const options = decisionOptionsFor(contentStatus);
  const [decision, setDecision] = React.useState<ModerationDecision>(
    options[0]?.value ?? "APPROVE",
  );
  const [reasonCode, setReasonCode] = React.useState<ModerationReasonCode>(
    defaultReasonFor(options[0]?.value ?? "APPROVE"),
  );
  const [note, setNote] = React.useState("");
  const [showNoteError, setShowNoteError] = React.useState(false);

  const noteTooLong = note.length > DECISION_NOTE_MAX_LENGTH;
  const destructive = options.find((option) => option.value === decision)?.destructive;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <div className="flex flex-col gap-1">
          <DialogTitle>Tinjau konten</DialogTitle>
          <DialogDescription>
            {item
              ? `Status saat ini: ${contentStatusLabel(contentStatus)}. Setiap keputusan tercatat di audit log.`
              : "Pilih keputusan untuk konten ini."}
          </DialogDescription>
        </div>

        {options.length === 0 ? (
          <p className="rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
            Tidak ada keputusan lanjutan untuk status ini. Muat ulang antrean.
          </p>
        ) : (
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (noteTooLong) {
                setShowNoteError(true);
                return;
              }
              onSubmit({
                decision,
                reasonCode,
                ...(note.trim() ? { note: note.trim() } : {}),
              });
            }}
          >
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="moderation-decision"
                className="text-sm font-medium text-foreground"
              >
                Keputusan
              </label>
              <Select
                id="moderation-decision"
                value={decision}
                onChange={(event) => {
                  const next = event.target.value as ModerationDecision;
                  setDecision(next);
                  setReasonCode(defaultReasonFor(next));
                }}
              >
                {options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
              <p className="text-xs text-muted-foreground">
                {options.find((option) => option.value === decision)?.description}
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="moderation-reason"
                className="text-sm font-medium text-foreground"
              >
                Alasan
              </label>
              <Select
                id="moderation-reason"
                value={reasonCode}
                onChange={(event) =>
                  setReasonCode(event.target.value as ModerationReasonCode)
                }
              >
                {MODERATION_REASONS.map((reason) => (
                  <option key={reason.value} value={reason.value}>
                    {reason.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="moderation-note"
                className="text-sm font-medium text-foreground"
              >
                Catatan internal{" "}
                <span className="font-normal text-muted-foreground">
                  (opsional)
                </span>
              </label>
              <Textarea
                id="moderation-note"
                value={note}
                rows={3}
                maxLength={DECISION_NOTE_MAX_LENGTH + 50}
                aria-invalid={showNoteError || undefined}
                aria-describedby="moderation-note-help"
                onChange={(event) => {
                  setNote(event.target.value);
                  if (event.target.value.length <= DECISION_NOTE_MAX_LENGTH) {
                    setShowNoteError(false);
                  }
                }}
              />
              <FieldMessage
                id="moderation-note-help"
                invalid={showNoteError}
                aria-live="polite"
              >
                {showNoteError
                  ? `Catatan maksimal ${DECISION_NOTE_MAX_LENGTH} karakter.`
                  : `${note.length}/${DECISION_NOTE_MAX_LENGTH} karakter. Jangan salin isi kesehatan atau keuangan privat.`}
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
                onClick={() => onOpenChange(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant={destructive ? "destructive" : "default"}
                className="min-h-11"
                disabled={submitting}
              >
                {submitting ? "Menyimpan..." : "Simpan keputusan"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

const DISMISS_REASONS = MODERATION_REASONS.filter((reason) =>
  ["NO_VIOLATION", "NEEDS_MORE_CONTEXT", "OTHER"].includes(reason.value),
);

interface DismissDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  submitting: boolean;
  errorMessage: string | null;
  onSubmit: (input: {
    reasonCode: ModerationReasonCode;
    note?: string;
  }) => void;
}

/** Close an OPEN report without changing the underlying content. */
export function DismissDialog({
  open,
  onOpenChange,
  submitting,
  errorMessage,
  onSubmit,
}: DismissDialogProps) {
  const [reasonCode, setReasonCode] = React.useState<ModerationReasonCode>(
    "NO_VIOLATION",
  );
  const [note, setNote] = React.useState("");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <div className="flex flex-col gap-1">
          <DialogTitle>Abaikan laporan</DialogTitle>
          <DialogDescription>
            Laporan ditutup tanpa mengubah status konten. Pelapor tidak
            mengetahui identitas moderator.
          </DialogDescription>
        </div>

        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit({
              reasonCode,
              ...(note.trim() ? { note: note.trim() } : {}),
            });
          }}
        >
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="dismiss-reason"
              className="text-sm font-medium text-foreground"
            >
              Alasan
            </label>
            <Select
              id="dismiss-reason"
              value={reasonCode}
              onChange={(event) =>
                setReasonCode(event.target.value as ModerationReasonCode)
              }
            >
              {DISMISS_REASONS.map((reason) => (
                <option key={reason.value} value={reason.value}>
                  {reason.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="dismiss-note"
              className="text-sm font-medium text-foreground"
            >
              Catatan internal{" "}
              <span className="font-normal text-muted-foreground">
                (opsional)
              </span>
            </label>
            <Textarea
              id="dismiss-note"
              value={note}
              rows={3}
              maxLength={DECISION_NOTE_MAX_LENGTH + 50}
              onChange={(event) => setNote(event.target.value)}
            />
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
            <Button
              type="submit"
              className="min-h-11"
              disabled={submitting}
            >
              {submitting ? "Menyimpan..." : "Abaikan laporan"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}