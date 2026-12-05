"use client";

import * as React from "react";
import { Paperclip, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldMessage } from "@/components/ui/field-message";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import {
  PAYMENT_PROOF_MAX_BYTES,
  PAYMENT_PROOF_MIMES,
  formatIdr,
  type KaryaAssignment,
} from "../constants";
import { assignmentErrorMessage } from "../assignment-api";
import { useSubmitPaymentProof } from "./partner-api";
import {
  signAndUpload,
  uploadValidationError,
  type UploadedFile,
} from "../upload";

interface PaymentProofFormProps {
  assignment: KaryaAssignment;
  userId: string | null;
  onSubmitted: (message: string) => void;
}

/**
 * Partner payment proof (`WBS 4.6`, PRD F04, `D-029`). `amountIdr` is locked to
 * the assignment's `rewardSnapshot`; the API rejects any other value. Uploading
 * proof is not a payment status by itself — the worker still confirms receipt.
 */
export function PaymentProofForm({
  assignment,
  userId,
  onSubmitted,
}: PaymentProofFormProps) {
  const submitProof = useSubmitPaymentProof(userId);
  const fieldId = React.useId();
  const [file, setFile] = React.useState<File | null>(null);
  const [fileError, setFileError] = React.useState<string | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [uploading, setUploading] = React.useState(false);
  // Reuse the signed proof on retry so a failed submit does not orphan uploads.
  const uploadedRef = React.useRef<{ file: File; uploaded: UploadedFile } | null>(
    null,
  );

  const busy = uploading || submitProof.isPending;

  function pickFile(selected: FileList | null) {
    const next = selected?.[0];
    if (!next) return;
    const invalid = uploadValidationError("KARYA_PAYMENT_PROOF", next);
    if (invalid) {
      setFileError(invalid);
      setFile(null);
      return;
    }
    setFileError(null);
    uploadedRef.current = null;
    setFile(next);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    if (!file) {
      setFormError("Lampirkan bukti pembayaran dulu.");
      return;
    }
    setUploading(true);
    try {
      const cached = uploadedRef.current;
      const uploaded =
        cached && cached.file === file
          ? cached.uploaded
          : await signAndUpload("KARYA_PAYMENT_PROOF", assignment.id, file);
      uploadedRef.current = { file, uploaded };
      submitProof.mutate(
        {
          assignmentId: assignment.id,
          proofObjectKey: uploaded.objectKey,
          amountIdr: assignment.rewardSnapshot,
        },
        {
          onSuccess: () => {
            uploadedRef.current = null;
            setFile(null);
            onSubmitted(
              "Bukti pembayaran terkirim. Pekerja akan mengonfirmasi penerimaannya.",
            );
          },
          onError: (error) => setFormError(assignmentErrorMessage(error)),
        },
      );
    } catch (error) {
      setFormError(assignmentErrorMessage(error));
    } finally {
      setUploading(false);
    }
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={submit} noValidate>
      <dl className="flex flex-wrap items-baseline gap-2">
        <dt className="text-sm text-muted-foreground">Nominal dibayar</dt>
        <dd className="text-base font-semibold text-foreground">
          {formatIdr(assignment.rewardSnapshot)}
        </dd>
      </dl>
      <p className="text-xs text-muted-foreground">
        Nominal dikunci sama dengan tarif yang disepakati. Transfer langsung ke
        pekerja di luar Pulih, lalu unggah bukti di sini.
      </p>

      <FormField
        id={fieldId}
        label="Bukti pembayaran"
        hint={`PDF, PNG, atau JPEG. Maks ${Math.round(
          PAYMENT_PROOF_MAX_BYTES / 1_048_576,
        )} MiB.`}
        error={fileError ?? undefined}
      >
        <Input
          id={fieldId}
          type="file"
          accept={PAYMENT_PROOF_MIMES.join(",")}
          disabled={busy}
          aria-invalid={fileError ? true : undefined}
          onChange={(event) => {
            pickFile(event.target.files);
            event.target.value = "";
          }}
        />
      </FormField>

      {file ? (
        <p className="flex items-center gap-2 text-xs text-foreground">
          <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="truncate">{file.name}</span>
        </p>
      ) : null}

      {formError ? (
        <FieldMessage invalid role="alert">
          {formError}
        </FieldMessage>
      ) : null}

      <Button type="submit" className="min-h-11 w-fit" disabled={busy}>
        <Upload className="h-4 w-4" aria-hidden="true" />
        {uploading
          ? "Mengunggah bukti..."
          : submitProof.isPending
            ? "Mengirim..."
            : "Kirim bukti pembayaran"}
      </Button>
    </form>
  );
}
