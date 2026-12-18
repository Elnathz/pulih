import { createHash } from 'node:crypto';
import {
  BadRequestException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type {
  JobDeliverableType,
  JobFundingStatus,
} from '../../generated/prisma/enums.js';

const invisibleChars = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD]/g;
const rawHtmlPattern = /[<>]/;
const prohibitedKaryaPattern =
  /\b(?:wajib\s+deposit|deposit\s+dulu|biaya\s+pendaftaran|biaya\s+daftar|uang\s+jaminan|transfer\s+deposit|referral\s+berbayar|review\s+palsu|ulasan\s+palsu|manipulasi\s+ulasan|beli\s+bintang\s+5|slot\s+gacor|link\s+alternatif|bonus\s+deposit|joki\s+balik\s+modal|wajib\s+mengaku\s+pernah\s+berjudi|pengakuan\s+judi\s+wajib)\b/i;
const idrIntegerPattern = /^\d{1,12}$/;
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const KARYA_NON_ESCROW_NOTICE =
  'Pendanaan terkonfirmasi adalah hasil verifikasi komitmen mitra, bukan saldo dompet digital atau escrow Pulih. Pembayaran dilakukan langsung oleh mitra dan dikonfirmasi oleh pekerja.';

export const KARYA_SANDBOX_NOTICE =
  'Pekerjaan SANDBOX (demo simulasi): tidak menjanjikan pembayaran uang sungguhan dan terpisah penuh dari pekerjaan live.';

export function parseRewardIdr(raw: string): bigint {
  const trimmed = raw.trim();
  if (!idrIntegerPattern.test(trimmed)) {
    throw new UnprocessableEntityException();
  }
  return BigInt(trimmed);
}

export const MAX_SUBMISSION_FILE_BYTES = 10_485_760; // 10 MiB (TDD 8)
export const MAX_SIGNED_SUBMISSION_BYTES = MAX_SUBMISSION_FILE_BYTES;
export const MAX_PAYMENT_PROOF_BYTES = 5_242_880; // 5 MiB (TDD 8)
export const UPLOAD_SIGN_RATE_LIMIT_MAX = 20;
export const UPLOAD_SIGN_RATE_LIMIT_WINDOW_MS = 10 * 60_000;

const MIME_TO_EXTENSIONS: Record<string, readonly string[]> = {
  'application/pdf': ['pdf'],
  'image/png': ['png'],
  'image/jpeg': ['jpg', 'jpeg'],
  'text/plain': ['txt'],
  'text/csv': ['csv'],
  'video/mp4': ['mp4'],
};

const ALLOWED_VIDEO_MIMES = new Set<string>(['video/mp4']);

export const ALLOWED_SUBMISSION_MIMES = new Set<string>(
  Object.keys(MIME_TO_EXTENSIONS).filter(
    (mime) => !ALLOWED_VIDEO_MIMES.has(mime),
  ),
);

export function submissionAllowedMimes(
  deliverableType: JobDeliverableType | undefined,
): ReadonlySet<string> {
  return deliverableType === 'VIDEO'
    ? ALLOWED_VIDEO_MIMES
    : ALLOWED_SUBMISSION_MIMES;
}

export const ALLOWED_PAYMENT_PROOF_MIMES = new Set<string>([
  'application/pdf',
  'image/png',
  'image/jpeg',
]);

const ALLOWED_SAFE_EXTENSIONS = new Set<string>(
  Object.values(MIME_TO_EXTENSIONS).flat(),
);

const ALLOWED_PAYMENT_PROOF_EXTENSIONS = new Set<string>(
  [...ALLOWED_PAYMENT_PROOF_MIMES].flatMap(
    (mime) => MIME_TO_EXTENSIONS[mime] ?? [],
  ),
);

export function extensionMatchesMime(pathOrName: string, mime: string): boolean {
  const normalizedMime = mime.trim().toLowerCase();
  if (!Object.hasOwn(MIME_TO_EXTENSIONS, normalizedMime)) return false;
  const allowedExts = MIME_TO_EXTENSIONS[normalizedMime];
  if (!allowedExts) return false;
  const leaf = pathOrName.slice(pathOrName.lastIndexOf('/') + 1);
  const lastDot = leaf.lastIndexOf('.');
  if (lastDot <= 0 || lastDot === leaf.length - 1) return false;
  const ext = leaf.slice(lastDot + 1).toLowerCase();
  return allowedExts.includes(ext);
}

const submissionFileNamePattern = /^[a-zA-Z0-9._-]{1,128}$/;

export type KaryaUploadPurpose = 'KARYA_SUBMISSION' | 'KARYA_PAYMENT_PROOF';

export function sanitizeUploadFileName(
  raw: string,
  validatedMime?: string,
): string {
  const trimmed = raw.normalize('NFKC').trim();
  if (
    trimmed.length === 0 ||
    trimmed.length > 120 ||
    trimmed.includes('/') ||
    trimmed.includes('\\') ||
    trimmed.includes('..') ||
    trimmed.includes('\u0000')
  ) {
    throw new UnprocessableEntityException();
  }

  const lastDot = trimmed.lastIndexOf('.');
  if (lastDot <= 0 || lastDot === trimmed.length - 1) {
    throw new UnprocessableEntityException();
  }

  const ext = trimmed.slice(lastDot + 1).toLowerCase();
  if (!ALLOWED_SAFE_EXTENSIONS.has(ext)) {
    throw new UnprocessableEntityException();
  }
  if (validatedMime !== undefined) {
    const allowedForMime = MIME_TO_EXTENSIONS[validatedMime];
    if (!allowedForMime || !allowedForMime.includes(ext)) {
      throw new UnprocessableEntityException();
    }
  }

  const baseRaw = trimmed
    .slice(0, lastDot)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 56);

  if (baseRaw.length === 0) {
    throw new UnprocessableEntityException();
  }

  return `${baseRaw}.${ext}`;
}

export function buildPrivateObjectKey(
  purpose: KaryaUploadPurpose,
  assignmentId: string,
  safeFileName: string,
  uniqueId: string,
): string {
  const folder =
    purpose === 'KARYA_SUBMISSION' ? 'submissions' : 'payment-proof';
  return `karya/assignments/${assignmentId}/${folder}/${uniqueId}-${safeFileName}`;
}

export function validateUploadRequest(
  purpose: KaryaUploadPurpose,
  rawMime: string,
  sizeBytes: number,
  deliverableType?: JobDeliverableType,
): { mime: string; maxBytes: number } {
  const mime = rawMime.trim().toLowerCase();
  const allowedMimes =
    purpose === 'KARYA_SUBMISSION'
      ? submissionAllowedMimes(deliverableType)
      : ALLOWED_PAYMENT_PROOF_MIMES;
  const maxBytes =
    purpose === 'KARYA_SUBMISSION'
      ? MAX_SIGNED_SUBMISSION_BYTES
      : MAX_PAYMENT_PROOF_BYTES;

  if (!allowedMimes.has(mime)) {
    throw new UnprocessableEntityException();
  }
  if (!Number.isInteger(sizeBytes) || sizeBytes < 1 || sizeBytes > maxBytes) {
    throw new UnprocessableEntityException();
  }
  return { mime, maxBytes };
}

export function validatePaymentProofObjectKey(
  assignmentId: string,
  rawKey: string,
): string {
  const key = rawKey.trim();
  const expectedPrefix = `karya/assignments/${assignmentId}/payment-proof/`;
  if (
    key.length > 512 ||
    !key.startsWith(expectedPrefix) ||
    key.includes('..') ||
    key.includes('\\')
  ) {
    throw new UnprocessableEntityException();
  }
  const leaf = key.slice(expectedPrefix.length);
  if (!submissionFileNamePattern.test(leaf) || leaf === '.' || leaf === '..') {
    throw new UnprocessableEntityException();
  }
  const lastDot = leaf.lastIndexOf('.');
  const ext = lastDot > 0 ? leaf.slice(lastDot + 1).toLowerCase() : '';
  if (!ALLOWED_PAYMENT_PROOF_EXTENSIONS.has(ext)) {
    throw new UnprocessableEntityException();
  }
  return key;
}

export function sanitizePlainText(
  raw: string,
  minLength: number,
  maxLength: number,
): string {
  const normalized = raw
    .normalize('NFKC')
    .replace(invisibleChars, '')
    .replace(/\r\n?/g, '\n')
    .trim();

  if (
    normalized.length < minLength ||
    normalized.length > maxLength ||
    normalized.includes('\u0000') ||
    rawHtmlPattern.test(normalized)
  ) {
    throw new UnprocessableEntityException();
  }

  return normalized;
}

export function sanitizeKaryaText(
  raw: string,
  minLength: number,
  maxLength: number,
): string {
  const normalized = sanitizePlainText(raw, minLength, maxLength);
  if (prohibitedKaryaPattern.test(normalized)) {
    throw new UnprocessableEntityException();
  }
  return normalized;
}

export interface SubmissionFileInput {
  objectKey: string;
  mime: string;
  sizeBytes: number;
}

export interface ValidatedSubmissionFile {
  objectKey: string;
  mime: string;
  sizeBytes: bigint;
}

export function validateSubmissionFiles(
  assignmentId: string,
  files: SubmissionFileInput[],
): ValidatedSubmissionFile[] {
  if (files.length > 5) {
    throw new UnprocessableEntityException();
  }
  const expectedPrefix = `karya/assignments/${assignmentId}/submissions/`;
  const seen = new Set<string>();
  const validated: ValidatedSubmissionFile[] = [];

  for (const file of files) {
    const key = file.objectKey.trim();
    const mime = file.mime.trim().toLowerCase();
    if (
      key.length > 512 ||
      !key.startsWith(expectedPrefix) ||
      key.includes('..') ||
      key.includes('\\')
    ) {
      throw new UnprocessableEntityException();
    }
    const leaf = key.slice(expectedPrefix.length);
    if (!submissionFileNamePattern.test(leaf) || leaf === '.' || leaf === '..') {
      throw new UnprocessableEntityException();
    }
    if (seen.has(key)) {
      throw new UnprocessableEntityException();
    }
    seen.add(key);

    if (!extensionMatchesMime(leaf, mime)) {
      throw new UnprocessableEntityException();
    }
    if (
      !Number.isInteger(file.sizeBytes) ||
      file.sizeBytes < 1 ||
      file.sizeBytes > MAX_SUBMISSION_FILE_BYTES
    ) {
      throw new UnprocessableEntityException();
    }

    validated.push({
      objectKey: key,
      mime,
      sizeBytes: BigInt(file.sizeBytes),
    });
  }

  return validated;
}

export function assertDeliverableRequirements(
  deliverableType: JobDeliverableType,
  textBody: string | null,
  files: readonly Pick<ValidatedSubmissionFile, 'mime'>[],
): void {
  if (deliverableType === 'TEXT') {
    if (!textBody || files.length > 0) {
      throw new UnprocessableEntityException();
    }
    return;
  }
  const allowedMimes = submissionAllowedMimes(deliverableType);
  if (
    files.length === 0 ||
    (deliverableType === 'TEXT_AND_FILE' && !textBody) ||
    files.some((file) => !allowedMimes.has(file.mime))
  ) {
    throw new UnprocessableEntityException();
  }
}

export function assertFundingPublishInvariant(
  jobDemoOnly: boolean,
  partnerDemoOnly: boolean,
  fundingStatus: JobFundingStatus,
): void {
  if (fundingStatus === 'UNFUNDED') {
    throw new UnprocessableEntityException();
  }
  if (jobDemoOnly) {
    if (fundingStatus !== 'SANDBOX_FUNDED') {
      throw new UnprocessableEntityException();
    }
    return;
  }
  if (partnerDemoOnly || fundingStatus !== 'CONFIRMED') {
    throw new UnprocessableEntityException();
  }
}

export function fundingLabelOf(
  demoOnly: boolean,
  fundingStatus: JobFundingStatus,
): string {
  if (demoOnly || fundingStatus === 'SANDBOX_FUNDED') {
    return 'Sandbox Demo (Simulasi)';
  }
  if (fundingStatus === 'CONFIRMED') {
    return 'Pendanaan Terkonfirmasi (Bukan Escrow)';
  }
  return 'Belum Didanai';
}

export function karyaRequestHash(operation: string, payload: unknown): string {
  return createHash('sha256')
    .update(`pulih:${operation}:v1\0`)
    .update(JSON.stringify(payload))
    .digest('hex');
}

export interface KaryaCursor {
  ts: Date;
  id: string;
}

export function encodeKaryaCursor(cursor: KaryaCursor): string {
  return Buffer.from(
    JSON.stringify({ ts: cursor.ts.toISOString(), id: cursor.id }),
    'utf8',
  ).toString('base64url');
}

export function decodeKaryaCursor(raw: string): KaryaCursor {
  try {
    const parsed = JSON.parse(
      Buffer.from(raw, 'base64url').toString('utf8'),
    ) as { ts?: unknown; id?: unknown };
    if (
      typeof parsed.ts !== 'string' ||
      typeof parsed.id !== 'string' ||
      !uuidPattern.test(parsed.id)
    ) {
      throw new BadRequestException();
    }
    const ts = new Date(parsed.ts);
    if (Number.isNaN(ts.getTime())) throw new BadRequestException();
    return { ts, id: parsed.id };
  } catch {
    throw new BadRequestException();
  }
}
