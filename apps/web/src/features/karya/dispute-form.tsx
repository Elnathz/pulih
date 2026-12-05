"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldMessage } from "@/components/ui/field-message";
import { FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import { type KaryaAssignment } from "./constants";
import { assignmentErrorMessage, useOpenDispute } from "./assignment-api";

interface DisputeFormProps {
  assignment: KaryaAssignment;
  userId: string | null;
  onOpened: (message: string) => void;
}

const MIN_REASON = 10;

/**
 * Opens a dispute on an assignment (`WBS 4.6`, PRD F04). Available to both the
 * worker and the partner while the status is disputable and no dispute is open.
 */
export function DisputeForm({ assignment, userId, onOpened }: DisputeFormProps) {
  const openDispute = useOpenDispute(userId);
  const [open, setOpen] = React.useState(false);
  const [reason, setReason] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);

  function submit() {
    setFormError(null);
    if (reason.trim().length < MIN_REASON) {
      setFormError(`Jelaskan masalahnya minimal ${MIN_REASON} karakter.`);
      return;
    }
    openDispute.mutate(
      { assignmentId: assignment.id, reason: reason.trim() },
      {
        onSuccess: () => {
          setReason("");
          setOpen(false);
          onOpened("Sengketa diajukan. Tim Karya akan meninjau kasus ini.");
        },
        onError: (error) => setFormError(assignmentErrorMessage(error)),
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        type="button"
        variant="outline"
        className="min-h-11 w-fit"
        onClick={() => {
          openDispute.reset();
          setFormError(null);
          setOpen(true);
        }}
      >
        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        Ajukan sengketa
      </Button>

      <DialogContent>
        <DialogTitle>Ajukan sengketa</DialogTitle>
        <DialogDescription>
          Pakai ini bila hasil, revisi, atau pembayaran tidak sesuai kesepakatan.
          Status pekerjaan membeku sampai tim Karya menyelesaikannya.
        </DialogDescription>

        <FormField
          id="dispute-reason"
          label="Alasan sengketa"
          hint={`${reason.trim().length}/${MIN_REASON} karakter minimal.`}
          error={formError ?? undefined}
        >
          <Textarea
            id="dispute-reason"
            value={reason}
            rows={5}
            maxLength={2000}
            disabled={openDispute.isPending}
            aria-invalid={formError ? true : undefined}
            onChange={(event) => setReason(event.target.value)}
          />
        </FormField>

        {formError ? (
          <FieldMessage invalid role="alert">
            {formError}
          </FieldMessage>
        ) : null}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={openDispute.isPending}
            onClick={() => setOpen(false)}
          >
            Batal
          </Button>
          <Button
            type="button"
            className="min-h-11"
            disabled={openDispute.isPending}
            onClick={submit}
          >
            {openDispute.isPending ? "Mengirim..." : "Ajukan sengketa"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
