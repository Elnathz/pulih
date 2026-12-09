import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';
import {
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type {
  GamblingReportCategory,
  GamblingReportStatus,
} from '../../generated/prisma/enums.js';
import type { OfficialReportChannelDto } from './reporting.dto.js';

export const NON_REWARD_NOTICE =
  'Pelaporan bersifat sukarela untuk perlindungan bersama. Tidak ada imbalan, poin, atau hadiah uang per laporan, dan status pemblokiran tidak dibuat tanpa konfirmasi kanal resmi.';

const TRACKING_PARAM_PREFIXES = ['utm_'] as const;
const TRACKING_PARAM_NAMES = new Set([
  'fbclid',
  'gclid',
  'yclid',
  'mc_cid',
  'mc_eid',
  'ref',
  'ref_src',
  'igshid',
]);

const ALLOWED_TRANSITIONS: Readonly<
  Record<GamblingReportStatus, readonly GamblingReportStatus[]>
> = {
  SUBMITTED: ['UNDER_REVIEW', 'NEEDS_INFO', 'REJECTED'],
  UNDER_REVIEW: ['NEEDS_INFO', 'READY_TO_REPORT', 'REJECTED'],
  NEEDS_INFO: ['UNDER_REVIEW', 'READY_TO_REPORT', 'REJECTED'],
  READY_TO_REPORT: ['FORWARDED', 'REJECTED'],
  FORWARDED: ['EXTERNAL_UPDATE'],
  EXTERNAL_UPDATE: [],
  REJECTED: [],
};

const MAX_FUTURE_SKEW_MS = 5 * 60 * 1000;
const MAX_OBSERVED_AGE_MS = 5 * 365 * 24 * 60 * 60 * 1000;

function readEncryptionKey(): { key: Buffer; version: string } {
  const value = process.env.APP_ENCRYPTION_KEY ?? '';
  const version = process.env.KEY_VERSION ?? '1';
  if (
    !/^[A-Za-z0-9+/]{43}=$/.test(value) ||
    !/^[1-9]\d{0,8}$/.test(version)
  ) {
    throw new ServiceUnavailableException();
  }
  return { key: Buffer.from(value, 'base64'), version };
}

function readReportHmacKey(): Buffer {
  const raw = (process.env.REPORT_HMAC_KEY ?? '').trim();
  if (raw.length < 16) {
    throw new ServiceUnavailableException();
  }
  if (/^[A-Za-z0-9+/]{43}=$/.test(raw)) {
    return Buffer.from(raw, 'base64');
  }
  if (/^[a-f0-9]{64}$/i.test(raw)) {
    return Buffer.from(raw, 'hex');
  }
  return Buffer.from(raw, 'utf8');
}

function seal(key: Buffer, plaintext: Buffer, scope: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(scope);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString(
    'base64url',
  );
}

function unseal(key: Buffer, value: string, scope: Buffer): Buffer {
  const blob = Buffer.from(value, 'base64url');
  if (blob.length < 28) throw new ServiceUnavailableException();
  const decipher = createDecipheriv('aes-256-gcm', key, blob.subarray(0, 12));
  decipher.setAAD(scope);
  decipher.setAuthTag(blob.subarray(12, 28));
  return Buffer.concat([decipher.update(blob.subarray(28)), decipher.final()]);
}

type ReportCipherField = 'target' | 'description' | 'official-ref';

function reportAad(
  field: ReportCipherField,
  reportId: string,
  version: string,
  part: 'key' | 'body',
): Buffer {
  return Buffer.from(
    JSON.stringify([`report-${field}`, reportId, version, part]),
  );
}

export function encryptReportField(
  field: ReportCipherField,
  plaintext: string,
  reportId: string,
): string {
  const { key, version } = readEncryptionKey();
  const dataKey = randomBytes(32);
  const wrapped = seal(
    key,
    dataKey,
    reportAad(field, reportId, version, 'key'),
  );
  const body = seal(
    dataKey,
    Buffer.from(plaintext, 'utf8'),
    reportAad(field, reportId, version, 'body'),
  );
  return [version, wrapped, body].join('.');
}

export function decryptReportField(
  field: ReportCipherField,
  ciphertext: string,
  reportId: string,
): string {
  const { key, version } = readEncryptionKey();
  try {
    const parts = ciphertext.split('.');
    if (parts.length !== 3 || parts[0] !== version) {
      throw new ServiceUnavailableException();
    }
    const dataKey = unseal(
      key,
      parts[1],
      reportAad(field, reportId, version, 'key'),
    );
    return unseal(
      dataKey,
      parts[2],
      reportAad(field, reportId, version, 'body'),
    ).toString('utf8');
  } catch {
    throw new ServiceUnavailableException();
  }
}

export function assertNoRawHtml(value: string): void {
  if (value.includes('<') || value.includes('>') || value.includes('\u0000')) {
    throw new UnprocessableEntityException();
  }
}

function isTrackingParam(name: string): boolean {
  const lower = name.toLowerCase();
  if (TRACKING_PARAM_NAMES.has(lower)) return true;
  return TRACKING_PARAM_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

function normalizeUrlString(raw: string): string {
  const trimmed = raw.trim();
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    const host = parsed.hostname.toLowerCase().replace(/\.+$/, '');
    if (!host) return trimmed.toLowerCase();
    const port =
      parsed.port &&
      !((parsed.protocol === 'https:' && parsed.port === '443') ||
        (parsed.protocol === 'http:' && parsed.port === '80'))
        ? `:${parsed.port}`
        : '';
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    const keptParams: Array<[string, string]> = [];
    for (const [k, v] of parsed.searchParams.entries()) {
      if (!isTrackingParam(k)) {
        keptParams.push([k, v]);
      }
    }
    keptParams.sort(([aKey, aVal], [bKey, bVal]) =>
      aKey === bKey ? aVal.localeCompare(bVal) : aKey.localeCompare(bKey),
    );
    const search =
      keptParams.length > 0
        ? `?${new URLSearchParams(keptParams).toString()}`
        : '';
    return `${host}${port}${cleanPath}${search}`;
  } catch {
    return trimmed.replace(/#.*$/, '').replace(/\s+/g, ' ').toLowerCase();
  }
}

export function normalizeReportTarget(
  category: GamblingReportCategory,
  raw: string,
): string {
  assertNoRawHtml(raw);
  const trimmed = raw.trim();
  if (trimmed.length < 3) {
    throw new UnprocessableEntityException();
  }
  switch (category) {
    case 'SITE_URL':
      return normalizeUrlString(trimmed);
    case 'SOCIAL_ACCOUNT':
      return trimmed
        .replace(/^@+/, '')
        .replace(/\s+/g, ' ')
        .toLowerCase();
    case 'BANK_OR_EWALLET_ACCOUNT':
      return trimmed
        .replace(/(?<=\d)[\s-]+(?=\d)/g, '')
        .replace(/\s+/g, ' ')
        .toLowerCase();
    case 'PROMO_CONTENT':
      return trimmed.replace(/\s+/g, ' ').toLowerCase();
  }
}

function defangPlainTextUrls(text: string): string {
  return text
    .replace(/https:\/\//gi, 'hxxps://')
    .replace(/http:\/\//gi, 'hxxp://')
    .replace(/\bwww\./gi, 'www[.]')
    .replace(
      /\b([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)\.([a-z]{2,12})\b/gi,
      '$1[.]$2',
    );
}

export function defangTargetForDisplay(
  category: GamblingReportCategory,
  raw: string,
): string {
  const clean = raw.trim().replace(/[<>]/g, '');
  if (category === 'SITE_URL') {
    const normalized = normalizeUrlString(clean);
    return defangPlainTextUrls(normalized);
  }
  return defangPlainTextUrls(clean);
}

export function buildSafeSummary(input: {
  category: GamblingReportCategory;
  platform: string;
  targetDisplay: string;
  observedAtIso: string;
  description?: string | null;
}): string {
  const lines = [
    `Kategori: ${input.category}`,
    `Platform: ${defangPlainTextUrls(input.platform.trim())}`,
    `Target (teks non-klik): ${defangPlainTextUrls(input.targetDisplay)}`,
    `Waktu pengamatan (UTC): ${input.observedAtIso}`,
  ];
  const trimmedDescription = input.description?.trim();
  if (trimmedDescription) {
    lines.push(`Catatan: ${defangPlainTextUrls(trimmedDescription)}`);
  }
  lines.push(
    'Ringkasan ini disusun sebagai teks biasa non-klik untuk membantu pelaporan mandiri ke kanal resmi pemerintah.',
  );
  return lines.join('\n');
}

export function computeTargetHash(
  category: GamblingReportCategory,
  normalizedTarget: string,
): string {
  const key = readReportHmacKey();
  return createHmac('sha256', key)
    .update(`${category}:${normalizedTarget}`)
    .digest('hex');
}

export function generateGuestTrackingToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashGuestTrackingToken(token: string): string {
  const key = readReportHmacKey();
  return createHmac('sha256', key)
    .update(`guest-token:${token.trim()}`)
    .digest('hex');
}

export function verifyGuestTrackingToken(
  token: string,
  storedHash: string,
): boolean {
  const trimmed = token.trim();
  if (!trimmed || !/^[a-f0-9]{64}$/i.test(storedHash)) {
    return false;
  }
  const actual = Buffer.from(hashGuestTrackingToken(trimmed), 'hex');
  const expected = Buffer.from(storedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

export function resolveOfficialChannel(
  category: GamblingReportCategory,
): OfficialReportChannelDto {
  if (category === 'BANK_OR_EWALLET_ACCOUNT') {
    return {
      code: 'CEK_REKENING',
      name: 'CekRekening Komdigi',
      url: 'https://cekrekening.id/',
      guidance:
        'Salin ringkasan teks non-klik ini dan ajukan laporan rekening terindikasi ilegal melalui portal resmi CekRekening.',
    };
  }
  return {
    code: 'ADUAN_KONTEN',
    name: 'AduanKonten Komdigi',
    url: 'https://aduankonten.id/',
    guidance:
      'Salin ringkasan teks non-klik ini dan ajukan laporan situs, akun, atau konten promosi judi online melalui portal resmi AduanKonten tanpa mengunjungi situs judi.',
  };
}

export function canTransitionReportStatus(
  from: GamblingReportStatus,
  to: GamblingReportStatus,
): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function parseObservedAt(raw: string, now: Date = new Date()): Date {
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    throw new UnprocessableEntityException();
  }
  const diff = parsed.getTime() - now.getTime();
  if (diff > MAX_FUTURE_SKEW_MS || now.getTime() - parsed.getTime() > MAX_OBSERVED_AGE_MS) {
    throw new UnprocessableEntityException();
  }
  return parsed;
}

export function sanitizeEvidenceFileName(raw: string): string {
  const base = raw
    .trim()
    .replace(/^.*[\\/]/, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.{2,}/g, '.')
    .slice(0, 80);
  if (!base || base === '.' || base === '..') {
    throw new UnprocessableEntityException();
  }
  return base;
}
