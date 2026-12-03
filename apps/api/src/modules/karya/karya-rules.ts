import { createHash } from 'node:crypto';
import {
  BadRequestException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { JobFundingStatus } from '../../generated/prisma/enums.js';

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

export function sanitizeKaryaText(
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
    normalized.includes('\u0000')
  ) {
    throw new UnprocessableEntityException();
  }

  if (
    rawHtmlPattern.test(normalized) ||
    prohibitedKaryaPattern.test(normalized)
  ) {
    throw new UnprocessableEntityException();
  }

  return normalized;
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
