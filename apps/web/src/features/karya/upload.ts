"use client";

import type { components } from "@pulih/contracts";
import { apiRequest } from "@/lib/api/client";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  PAYMENT_PROOF_MAX_BYTES,
  PAYMENT_PROOF_MIMES,
  SUBMISSION_MAX_BYTES,
  SUBMISSION_MIMES,
  VIDEO_SUBMISSION_MIME,
  type KaryaAssignment,
} from "./constants";

type SignedUpload = components["schemas"]["SignedUploadDto"];
type SignedDownload = components["schemas"]["SignedDownloadDto"];

export type UploadPurpose = "KARYA_SUBMISSION" | "KARYA_PAYMENT_PROOF";

export interface UploadedFile {
  objectKey: string;
  mime: string;
  sizeBytes: number;
}

function limitsFor(purpose: UploadPurpose) {
  return purpose === "KARYA_SUBMISSION"
    ? {
        maxBytes: SUBMISSION_MAX_BYTES,
        allowed: SUBMISSION_MIMES,
        formatHint: "PDF, PNG, JPEG, TXT, atau CSV",
      }
    : {
        maxBytes: PAYMENT_PROOF_MAX_BYTES,
        allowed: PAYMENT_PROOF_MIMES,
        formatHint: "PDF, PNG, atau JPEG",
      };
}

/**
 * UX-only check before spending an upload. The API re-validates MIME, size, and
 * the file itself in storage (`D-029`); this never decides access.
 */
export function uploadValidationError(
  purpose: UploadPurpose,
  file: File,
  deliverableType?: KaryaAssignment["deliverableTypeSnapshot"],
): string | null {
  const { maxBytes, allowed, formatHint } = limitsFor(purpose);
  const mime = file.type.toLowerCase();
  if (purpose === "KARYA_SUBMISSION" && deliverableType === "VIDEO") {
    if (mime !== VIDEO_SUBMISSION_MIME || !/\.mp4$/i.test(file.name)) {
      return "Pilih video dalam format MP4.";
    }
  } else if (!allowed.includes(mime)) {
    return `Jenis berkas tidak didukung. Pakai ${formatHint} sesuai jenis berkas.`;
  }
  if (file.size < 1) {
    return "Berkas kosong, pilih berkas lain.";
  }
  if (file.size > maxBytes) {
    return `Berkas melebihi batas ${Math.round(maxBytes / 1_048_576)} MiB.`;
  }
  return null;
}

async function accessToken(): Promise<string | undefined> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return undefined;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? undefined;
}

/**
 * Sign, then PUT the file straight to the private bucket. Only the returned
 * `objectKey` is sent to the assignment, never the signed URL (`TDD 8`).
 */
export async function signAndUpload(
  purpose: UploadPurpose,
  assignmentId: string,
  file: File,
  deliverableType?: KaryaAssignment["deliverableTypeSnapshot"],
): Promise<UploadedFile> {
  const invalid = uploadValidationError(purpose, file, deliverableType);
  if (invalid) throw new Error(invalid);

  const response = await apiRequest<SignedUpload>("/uploads/sign", {
    method: "POST",
    body: {
      purpose,
      assignmentId,
      fileName: file.name,
      mime: file.type,
      sizeBytes: file.size,
    },
    accessToken: await accessToken(),
  });

  const ticket = response.data;
  const upload = await fetch(ticket.uploadUrl, {
    method: "PUT",
    body: file,
    headers: { "Content-Type": file.type },
  });
  if (!upload.ok) {
    throw new Error("Unggahan berkas gagal di penyimpanan. Coba lagi.");
  }

  return { objectKey: ticket.objectKey, mime: file.type, sizeBytes: file.size };
}

/** Signed download URLs expire in minutes; call on demand and open right away. */
export async function getSignedDownloadUrl(
  assignmentId: string,
  objectKey: string,
): Promise<string> {
  const response = await apiRequest<SignedDownload>("/uploads/sign-download", {
    method: "POST",
    body: { assignmentId, objectKey },
    accessToken: await accessToken(),
  });
  return response.data.downloadUrl;
}
