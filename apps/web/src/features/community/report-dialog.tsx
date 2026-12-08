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
import { REPORT_NOTE_MAX_LENGTH, REPORT_REASONS } from "./constants";

interface ReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetLabel: string;
  submitting: boolean;
  errorMessage: string | null;
  submitted: boolean;
  onSubmit: (input: { reasonCode: string; note?: string }) => void;
}

/**
 * One dialog for posts and comments (`POST /community/reports`, TDD 6.2).
 * The reason list is the six codes a reader is allowed to pick; moderator-only
 * codes are never offered here.
 */
export function ReportDialog({
  open,
  onOpenChange,
  targetLabel,
  submitting,
  errorMessage,
  submitted,
  onSubmit,
}: ReportDialogProps) {
  const [reasonCode, setReasonCode] = React.useState<string>(
    REPORT_REASONS[0].value,
  );
  const [note, setNote] = React.useState("");
  const [showNoteError, setShowNoteError] = React.useState(false);

  React.useEffect(() => {
    if (open) return;
    // Reset only after the dialog closes so the success message stays readable.
    const timer = setTimeout(() => {
      setReasonCode(REPORT_REASONS[0].value);
      setNote("");
      setShowNoteError(false);
    }, 150);
    return () => clearTimeout(timer);
  }, [open]);

  const noteTooLong = note.length > REPORT_NOTE_MAX_LENGTH;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <div className="flex flex-col gap-1">
          <DialogTitle>Laporkan {targetLabel}</DialogTitle>
          <DialogDescription>
            Laporan diperiksa moderator. Pelapor tidak ditampilkan ke penulis
            kiriman, dan catatanmu disimpan terenkripsi.
          </DialogDescription>
        </div>

        {submitted ? (
          <div className="flex flex-col gap-3">
            <p className="rounded-md border border-border bg-secondary px-3 py-2 text-sm text-secondary-foreground">
              Laporan terkirim. Moderator akan meninjaunya. Kamu tidak perlu
              mengirim laporan kedua untuk kiriman yang sama.
            </p>
            <Button
              type="button"
              className="min-h-11 w-full"
              onClick={() => onOpenChange(false)}
            >
              Tutup
            </Button>
          </div>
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
                reasonCode,
                ...(note.trim() ? { note: note.trim() } : {}),
              });
            }}
          >
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="report-reason"
                className="text-sm font-medium text-foreground"
              >
                Alasan
              </label>
              <Select
                id="report-reason"
                value={reasonCode}
                onChange={(event) => setReasonCode(event.target.value)}
              >
                {REPORT_REASONS.map((reason) => (
                  <option key={reason.value} value={reason.value}>
                    {reason.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="report-note"
                className="text-sm font-medium text-foreground"
              >
                Catatan untuk moderator{" "}
                <span className="font-normal text-muted-foreground">
                  (opsional)
                </span>
              </label>
              <Textarea
                id="report-note"
                value={note}
                rows={3}
                maxLength={REPORT_NOTE_MAX_LENGTH + 50}
                aria-invalid={showNoteError || undefined}
                aria-describedby="report-note-help"
                onChange={(event) => {
                  setNote(event.target.value);
                  if (event.target.value.length <= REPORT_NOTE_MAX_LENGTH) {
                    setShowNoteError(false);
                  }
                }}
              />
              <FieldMessage
                id="report-note-help"
                invalid={showNoteError}
                aria-live="polite"
              >
                {showNoteError
                  ? `Catatan maksimal ${REPORT_NOTE_MAX_LENGTH} karakter.`
                  : `${note.length}/${REPORT_NOTE_MAX_LENGTH} karakter. Jangan tulis data pribadi.`}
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
                className="min-h-11"
                disabled={submitting}
              >
                {submitting ? "Mengirim laporan..." : "Kirim laporan"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}