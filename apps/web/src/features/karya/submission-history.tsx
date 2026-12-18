"use client";

import * as React from "react";
import { Download, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldMessage } from "@/components/ui/field-message";
import { EmptyState } from "@/components/shared/empty-state";
import {
  formatDeadline,
  reviewDecisionLabel,
  type KaryaAssignment,
} from "./constants";
import { getSignedDownloadUrl } from "./upload";

interface SubmissionHistoryProps {
  assignment: KaryaAssignment;
  /**
   * Whose view this trail is shown in. The empty copy and review wording differ
   * for the partner panel (`WBS 4.6`); data itself is identical.
   */
  perspective?: "worker" | "partner";
}

function formatBytes(value: string): string {
  const bytes = Number(value);
  if (!Number.isFinite(bytes) || bytes < 1) return "-";
  if (bytes < 1_024) return `${bytes} B`;
  if (bytes < 1_048_576) return `${Math.round(bytes / 1_024)} KB`;
  return `${(bytes / 1_048_576).toFixed(1)} MB`;
}

/**
 * Versioned submission trail with the partner's decision per version. Signed
 * download links are minted on click and never stored (`TDD 8`, `AGENTS 10`).
 */
export function SubmissionHistory({
  assignment,
  perspective = "worker",
}: SubmissionHistoryProps) {
  const submissions = assignment.submissions ?? [];
  const [pendingKey, setPendingKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const isPartner = perspective === "partner";

  if (submissions.length === 0) {
    return (
      <EmptyState
        icon={<FileText className="h-5 w-5" aria-hidden="true" />}
        title="Belum ada hasil terkirim"
        description={
          isPartner
            ? "Hasil pekerja muncul di sini setelah mereka mengirim pekerjaan."
            : "Hasil yang kamu kirim akan tercatat di sini beserta catatan tinjauan mitra."
        }
      />
    );
  }

  async function openFile(objectKey: string, key: string) {
    setError(null);
    setPendingKey(key);
    try {
      const url = await getSignedDownloadUrl(assignment.id, objectKey);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch {
      setError("Berkas gagal dibuka. Coba lagi sebentar.");
    } finally {
      setPendingKey(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {error ? (
        <FieldMessage invalid role="alert">
          {error}
        </FieldMessage>
      ) : null}

      <ol className="flex list-none flex-col gap-4">
        {submissions.map((submission) => (
          <li
            key={submission.id}
            className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-foreground">
                {perspective === "partner" ? "Kiriman ke-" + submission.version : "Versi " + submission.version}
              </p>
              <span className="text-xs text-muted-foreground">
                Dikirim {formatDeadline(submission.submittedAt)}
              </span>
            </div>

            {submission.textBody ? (
              <p className="whitespace-pre-line break-words text-sm leading-relaxed text-foreground">
                {submission.textBody}
              </p>
            ) : null}

            {submission.files.length > 0 ? (
              <ul className="flex list-none flex-col gap-2">
                {submission.files.map((file) => {
                  const key = `${submission.id}:${file.id}`;
                  return (
                    <li
                      key={file.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-muted px-3 py-2"
                    >
                      <span className="flex min-w-0 items-center gap-2 text-xs text-foreground">
                        <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          Berkas {file.mime} · {formatBytes(file.sizeBytes)}
                        </span>
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="min-h-11"
                        disabled={pendingKey === key}
                        onClick={() => void openFile(file.objectKey, key)}
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        {pendingKey === key ? "Membuka..." : "Buka"}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            ) : null}

            {submission.review ? (
              <div className="flex flex-col gap-1 rounded-md border border-border bg-secondary px-3 py-2 text-secondary-foreground">
                <p className="flex flex-wrap items-center gap-2 text-xs font-medium">
                  {isPartner ? "Tinjauanmu" : "Tinjauan mitra"}
                  <Badge variant="outline">
                    {reviewDecisionLabel(submission.review.decision)}
                  </Badge>
                </p>
                {submission.review.reason ? (
                  <p className="text-xs">{submission.review.reason}</p>
                ) : null}
                <p className="text-xs text-muted-foreground">
                  {formatDeadline(submission.review.createdAt)}
                </p>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                {isPartner ? "Belum kamu tinjau." : "Menunggu tinjauan mitra."}
              </p>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
