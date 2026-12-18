"use client";

import * as React from "react";
import { Paperclip, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldMessage } from "@/components/ui/field-message";
import { describedBy, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  SUBMISSION_MAX_BYTES,
  SUBMISSION_MAX_FILES,
  SUBMISSION_MIMES,
  VIDEO_SUBMISSION_MIME,
  type KaryaAssignment,
} from "./constants";
import { assignmentErrorMessage, useCreateSubmission } from "./assignment-api";
import { signAndUpload, uploadValidationError, type UploadedFile } from "./upload";

interface SubmissionFormProps {
  assignment: KaryaAssignment;
  userId: string | null;
  onSubmitted: (message: string) => void;
}

function needsText(type: KaryaAssignment["deliverableTypeSnapshot"]): boolean {
  return type === "TEXT" || type === "TEXT_AND_FILE";
}

function needsFile(type: KaryaAssignment["deliverableTypeSnapshot"]): boolean {
  return type === "FILE" || type === "TEXT_AND_FILE" || type === "VIDEO";
}

/**
 * Deliverable submission (`WBS 4.6`, PRD F04 FR-04.4, `D-029`). The snapshot
 * type decides what is mandatory; files are uploaded to the private bucket
 * first and only their `objectKey` is sent with the submission.
 */
export function SubmissionForm({
  assignment,
  userId,
  onSubmitted,
}: SubmissionFormProps) {
  const createSubmission = useCreateSubmission(userId);
  const [text, setText] = React.useState("");
  const [files, setFiles] = React.useState<File[]>([]);
  const [fileError, setFileError] = React.useState<string | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [uploading, setUploading] = React.useState(false);
  // Cache the signed upload per file so a retry after a failed submission
  // reuses the same objectKey instead of leaving orphaned uploads (D-029).
  const uploadedRef = React.useRef(new Map<File, UploadedFile>());

  const type = assignment.deliverableTypeSnapshot;
  const textRequired = needsText(type);
  const fileRequired = needsFile(type);
  const videoRequired = type === "VIDEO";
  const fileFormats = videoRequired ? "MP4" : "PDF, PNG, JPEG, TXT, atau CSV";
  const busy = uploading || createSubmission.isPending;

  function addFiles(selected: FileList | null) {
    if (!selected) return;
    const incoming = Array.from(selected);
    const next = [...files];
    for (const file of incoming) {
      const invalid = uploadValidationError("KARYA_SUBMISSION", file, type);
      if (invalid) {
        setFileError(invalid);
        return;
      }
      if (next.length >= SUBMISSION_MAX_FILES) {
        setFileError(`Maksimal ${SUBMISSION_MAX_FILES} berkas per pengiriman.`);
        return;
      }
      const duplicate = next.some(
        (item) => item.name === file.name && item.size === file.size,
      );
      if (!duplicate) next.push(file);
    }
    setFileError(null);
    setFiles(next);
  }

  function removeFile(index: number) {
    setFiles((current) => current.filter((_, position) => position !== index));
    setFileError(null);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const trimmed = text.trim();
    if (textRequired && trimmed.length === 0) {
      setFormError("Tulis hasil pekerjaanmu dulu sebelum mengirim.");
      return;
    }
    if (fileRequired && files.length === 0) {
      setFormError(
        videoRequired
          ? "Lampirkan minimal satu video MP4."
          : "Lampirkan minimal satu berkas hasil pekerjaan.",
      );
      return;
    }

    setUploading(true);
    try {
      const uploaded: UploadedFile[] = [];
      for (const file of files) {
        const cached = uploadedRef.current.get(file);
        if (cached) {
          uploaded.push(cached);
          continue;
        }
        const result = await signAndUpload(
          "KARYA_SUBMISSION", assignment.id, file, type,
        );
        uploadedRef.current.set(file, result);
        uploaded.push(result);
      }
      createSubmission.mutate(
        {
          assignmentId: assignment.id,
          textBody: trimmed.length > 0 ? trimmed : undefined,
          files: uploaded,
        },
        {
          onSuccess: () => {
            uploadedRef.current.clear();
            setText("");
            setFiles([]);
            onSubmitted("Hasil pekerjaan terkirim. Tunggu tinjauan mitra.");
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
    <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
      {textRequired ? (
        <FormField
          id="submission-text"
          label="Hasil pekerjaan"
          hint={`Maksimal 10.000 karakter. ${text.length}/10.000`}
        >
          <Textarea
            id="submission-text"
            value={text}
            maxLength={10_000}
            rows={6}
            disabled={busy}
            onChange={(event) => setText(event.target.value)}
          />
        </FormField>
      ) : null}

      {fileRequired ? (
        <div className="flex flex-col gap-2">
          <FormField
            id="submission-files"
            label={videoRequired ? "Video hasil" : "Berkas hasil"}
            hint={`${fileFormats}. Maks ${Math.round(
              SUBMISSION_MAX_BYTES / 1_048_576,
            )} MiB per berkas, maksimal ${SUBMISSION_MAX_FILES} berkas.`}
            error={fileError ?? undefined}
          >
            <Input
              id="submission-files"
              type="file"
              multiple
              accept={
                videoRequired
                  ? `${VIDEO_SUBMISSION_MIME},.mp4`
                  : SUBMISSION_MIMES.join(",")
              }
              disabled={busy || files.length >= SUBMISSION_MAX_FILES}
              aria-invalid={fileError ? true : undefined}
              aria-describedby={describedBy(
                "submission-files-hint",
                fileError ? "submission-files-error" : undefined,
              )}
              onChange={(event) => {
                addFiles(event.target.files);
                event.target.value = "";
              }}
            />
          </FormField>

          {files.length > 0 ? (
            <ul className="flex list-none flex-col gap-2">
              {files.map((file, index) => (
                <li
                  key={`${file.name}-${file.size}-${index}`}
                  className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted px-3 py-2"
                >
                  <span className="flex min-w-0 items-center gap-2 text-xs text-foreground">
                    <Paperclip className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{file.name}</span>
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="min-h-11"
                    disabled={busy}
                    aria-label={`Hapus ${file.name}`}
                    onClick={() => removeFile(index)}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {formError ? (
        <FieldMessage invalid role="alert">
          {formError}
        </FieldMessage>
      ) : null}

      <Button type="submit" className="min-h-11 w-fit" disabled={busy}>
        <Upload className="h-4 w-4" aria-hidden="true" />
        {uploading
          ? "Mengunggah berkas..."
          : createSubmission.isPending
            ? "Mengirim..."
            : "Kirim hasil"}
      </Button>
    </form>
  );
}
