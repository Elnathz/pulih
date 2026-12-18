import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from 'node:crypto';
import {
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { AvailabilitySlotStatus } from '../../generated/prisma/enums.js';

const MIN_SLOT_MINUTES = 15;
const MAX_SLOT_MINUTES = 180;
const invisibleChars = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD]/g;
const rawHtmlPattern = /[<>]/;

export const CONSULTATION_SANDBOX_NOTICE =
  'Mode Sandbox Terlabel: jadwal ini adalah simulasi teknis untuk demo TECHCOMFEST 2027, bukan sesi terapi atau layanan medis nyata. Untuk bantuan segera, hubungi layanan resmi Healing119 di halaman Bantuan.';

export const CONSULTATION_NON_CLINICAL_NOTICE =
  'Pulih bukan layanan medis, tidak memberikan diagnosis klinis, dan tidak memproses pembayaran sesi konsultasi.';

function activeKey() {
  const value = process.env.APP_ENCRYPTION_KEY ?? '';
  const version = process.env.KEY_VERSION ?? '1';
  if (!/^[A-Za-z0-9+/]{43}=$/.test(value) || !/^[1-9]\d{0,8}$/.test(version)) {
    throw new ServiceUnavailableException();
  }
  return { key: Buffer.from(value, 'base64'), version };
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

function noteAad(
  userId: string,
  appointmentId: string,
  version: string,
  field: 'key' | 'body',
): Buffer {
  return Buffer.from(
    JSON.stringify(['appointment-note', userId, appointmentId, version, field]),
  );
}

export function encryptAppointmentNote(
  note: string,
  userId: string,
  appointmentId: string,
): string {
  const { key, version } = activeKey();
  const dataKey = randomBytes(32);
  const wrapped = seal(
    key,
    dataKey,
    noteAad(userId, appointmentId, version, 'key'),
  );
  const body = seal(
    dataKey,
    Buffer.from(note, 'utf8'),
    noteAad(userId, appointmentId, version, 'body'),
  );
  return [version, wrapped, body].join('.');
}

export function decryptAppointmentNote(
  value: string,
  userId: string,
  appointmentId: string,
): string {
  const { key, version } = activeKey();
  try {
    const parts = value.split('.');
    if (parts.length !== 3 || parts[0] !== version) {
      throw new ServiceUnavailableException();
    }
    const dataKey = unseal(
      key,
      parts[1],
      noteAad(userId, appointmentId, version, 'key'),
    );
    return unseal(
      dataKey,
      parts[2],
      noteAad(userId, appointmentId, version, 'body'),
    ).toString('utf8');
  } catch {
    throw new ServiceUnavailableException();
  }
}

export function consultationRequestHash(parts: readonly unknown[]): string {
  const { key } = activeKey();
  return createHmac('sha256', key)
    .update('pulih:consultation:idempotency:v1\0')
    .update(JSON.stringify(parts))
    .digest('hex');
}

export function sanitizeConsultationText(
  raw: string,
  maxLength: number,
): string {
  const cleaned = raw.normalize('NFKC').replace(invisibleChars, '').trim();
  if (
    cleaned.length === 0 ||
    cleaned.length > maxLength ||
    rawHtmlPattern.test(cleaned)
  ) {
    throw new UnprocessableEntityException();
  }
  return cleaned;
}

export function validateSlotWindow(
  startsAtIso: string,
  endsAtIso: string,
  now: Date,
): { startsAt: Date; endsAt: Date } {
  const startsAt = new Date(startsAtIso);
  const endsAt = new Date(endsAtIso);
  if (!Number.isFinite(startsAt.getTime()) || !Number.isFinite(endsAt.getTime())) {
    throw new UnprocessableEntityException();
  }
  if (startsAt.getTime() <= now.getTime()) {
    throw new UnprocessableEntityException();
  }
  const durationMinutes = (endsAt.getTime() - startsAt.getTime()) / 60_000;
  if (durationMinutes < MIN_SLOT_MINUTES || durationMinutes > MAX_SLOT_MINUTES) {
    throw new UnprocessableEntityException();
  }
  return { startsAt, endsAt };
}

export function resolveSlotReleaseStatus(
  slotStartsAt: Date,
  now: Date,
): AvailabilitySlotStatus {
  return slotStartsAt.getTime() > now.getTime() ? 'OPEN' : 'CLOSED';
}
