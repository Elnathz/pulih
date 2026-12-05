"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";

interface VoidReasonDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  pending: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

const MIN_REASON = 3;

/**
 * Shared reason gate for every void action (`WBS 4.10`). The API stores the
 * reason as an audit trail, so the UI must never send a placeholder.
 */
export function VoidReasonDialog({
  title,
  description,
  confirmLabel,
  pending,
  errorMessage,
  onClose,
  onConfirm,
}: VoidReasonDialogProps) {
  const [reason, setReason] = React.useState("");
  const [localError, setLocalError] = React.useState<string | null>(null);

  function submit() {
    const trimmed = reason.trim();
    if (trimmed.length < MIN_REASON) {
      setLocalError(`Tulis alasan minimal ${MIN_REASON} karakter.`);
      return;
    }
    setLocalError(null);
    onConfirm(trimmed);
  }

  const error = localError ?? errorMessage;

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
        <FormField
          id="void-reason"
          label="Alasan pembatalan"
          error={error ?? undefined}
          hint="Alasan ikut tersimpan sebagai jejak audit."
        >
          <Textarea
            id="void-reason"
            rows={3}
            maxLength={250}
            value={reason}
            disabled={pending}
            aria-invalid={error ? true : undefined}
            onChange={(event) => setReason(event.target.value)}
          />
        </FormField>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={pending}
            onClick={onClose}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="min-h-11"
            disabled={pending}
            onClick={submit}
          >
            {pending ? "Membatalkan..." : confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
