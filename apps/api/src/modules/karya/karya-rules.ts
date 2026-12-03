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

export const MAX_SUBMISSION_FILE_BYTES = 26_214_400; // 25 MiB

export const ALLOWED_SUBMISSION_MIMES = new Set<string>([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'text/csv',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/zip',
]);

const submissionFileNamePattern = /^[a-zA-Z0-9._-]{1,128}$/;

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

    if (!ALLOWED_SUBMISSION_MIMES.has(mime)) {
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
  fileCount: number,
): void {
  if (deliverableType === 'TEXT') {
    if (!textBody || fileCount > 0) {
      throw new UnprocessableEntityException();
    }
    return;
  }
  if (deliverableType === 'FILE') {
    if (fileCount < 1) {
      throw new UnprocessableEntityException();
    }
    return;
  }
  if (!textBody || fileCount < 1) {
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
