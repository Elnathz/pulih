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
import {
  canRequestRevision,
  latestSubmission,
  type KaryaAssignment,
  type KaryaReviewDecision,
} from "../constants";
import { useReviewSubmission } from "./partner-api";
import { assignmentErrorMessage } from "../assignment-api";

interface ReviewDialogProps {
  assignment: KaryaAssignment;
  userId: string | null;
  onReviewed: (message: string) => void;
}

const DECISIONS: ReadonlyArray<{
  value: KaryaReviewDecision;
  label: string;
  hint: string;
}> = [
  {
    value: "APPROVE",
    label: "Setujui",
    hint: "Hasil diterima. Tugas lanjut ke tahap pembayaran.",
  },
  {
    value: "REVISE",
    label: "Minta revisi",
    hint: "Pekerja diberi kesempatan memperbaiki hasil.",
  },
  {
    value: "REJECT",
    label: "Tolak",
    hint: "Tugas dibatalkan. Pakai hanya bila hasil tidak bisa diperbaiki.",
  },
];

const MIN_REASON = 5;

/** Partner review dialog (`WBS 4.6`, PRD F04 FR-04.4, state machine di TDD 5.2). */
export function ReviewDialog({ assignment, userId, onReviewed }: ReviewDialogProps) {
  const review = useReviewSubmission(userId);
  const fieldId = React.useId();
  const [open, setOpen] = React.useState(false);
  const [decision, setDecision] = React.useState<KaryaReviewDecision>("APPROVE");
  const [reason, setReason] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);

  const submission = latestSubmission(assignment);
  const revisionAllowed = canRequestRevision(assignment);
  const reasonRequired = decision === "REVISE" || decision === "REJECT";

  function submit() {
    setFormError(null);
    if (!submission) {
      setFormError("Belum ada hasil yang bisa ditinjau.");
      return;
    }
    if (decision === "REVISE" && !revisionAllowed) {
      setFormError(
        "Jatah revisi habis atau tenggat sudah lewat, jadi revisi tidak bisa diminta.",
      );
      return;
    }
    if (reasonRequired && reason.trim().length < MIN_REASON) {
      setFormError(`Tulis alasan minimal ${MIN_REASON} karakter.`);
      return;
    }
    review.mutate(
      {
        submissionId: submission.id,
        assignmentId: assignment.id,
        decision,
        reason: reason.trim().length > 0 ? reason.trim() : undefined,
      },
      {
        onSuccess: () => {
          setReason("");
          setOpen(false);
          onReviewed(
            decision === "APPROVE"
              ? "Hasil disetujui. Lanjut kirim bukti pembayaran."
              : "Tinjauan terkirim ke pekerja.",
          );
        },
        onError: (error) => setFormError(assignmentErrorMessage(error)),
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        type="button"
        className="min-h-11"
        onClick={() => {
          review.reset();
          setDecision("APPROVE");
          setFormError(null);
          setOpen(true);
        }}
      >
        Tinjau hasil
      </Button>

      <DialogContent>
        <DialogTitle>Tinjau hasil pekerjaan</DialogTitle>
        <DialogDescription>
          Setujui bila hasil memenuhi kriteria, atau minta revisi dengan alasan
          jelas. Keputusan tidak bisa diubah setelah dikirim.
        </DialogDescription>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium text-foreground">Keputusan</legend>
          {DECISIONS.map((item) => {
            const disabled = item.value === "REVISE" && !revisionAllowed;
            return (
              <label
                key={item.value}
                className={`flex items-start gap-2 rounded-md border border-border px-3 py-2 text-sm ${
                  disabled ? "opacity-60" : ""
                }`}
              >
                <input
                  type="radio"
                  name={`${fieldId}-decision`}
                  value={item.value}
                  checked={decision === item.value}
                  disabled={disabled || review.isPending}
                  className="mt-1"
                  onChange={() => setDecision(item.value)}
                />
                <span className="flex flex-col gap-0.5">
                  <span className="font-medium text-foreground">{item.label}</span>
                  <span className="text-xs text-muted-foreground">
                    {item.hint}
                  </span>
                  {disabled ? (
                    <span className="text-xs text-muted-foreground">
                      Jatah revisi habis atau tenggat lewat.
                    </span>
                  ) : null}
                </span>
              </label>
            );
          })}
        </fieldset>

        <FormField
          id={`${fieldId}-reason`}
          label={reasonRequired ? "Alasan" : "Catatan (opsional)"}
          hint={
            reasonRequired
              ? `Wajib minimal ${MIN_REASON} karakter.`
              : "Boleh dikosongkan."
          }
          error={formError ?? undefined}
        >
          <Textarea
            id={`${fieldId}-reason`}
            value={reason}
            rows={4}
            maxLength={1000}
            disabled={review.isPending}
            aria-invalid={formError ? true : undefined}
            onChange={(event) => setReason(event.target.value)}
          />
        </FormField>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={review.isPending}
            onClick={() => setOpen(false)}
          >
            Batal
          </Button>
          <Button
            type="button"
            className="min-h-11"
            disabled={review.isPending}
            onClick={submit}
          >
            {review.isPending ? "Mengirim..." : "Kirim tinjauan"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
