import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from 'node:crypto';
import {
  BadRequestException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type {
  AppointmentStatus,
  ConversationStatus,
  JobAssignmentStatus,
} from '../../generated/prisma/enums.js';

export const MESSAGE_MAX_LENGTH = 1000;
export const MESSAGE_RATE_LIMIT_MAX = 20;
export const MESSAGE_RATE_LIMIT_WINDOW_MS = 60_000;
export const MAX_MESSAGE_PHOTO_BYTES = 5 * 1024 * 1024;
export const MESSAGE_PHOTO_URL_TTL_SECONDS = 60;

export function messagePhotoMetadata(mimeType: string | null | undefined) {
  return mimeType === 'image/jpeg' || mimeType === 'image/png'
    ? { mimeType } as const
    : undefined;
}

const invisibleChars = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD]/g;
const rawHtmlPattern = /[<>]/;
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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

function messageAad(
  conversationId: string,
  messageId: string,
  version: string,
  field: 'key' | 'body',
): Buffer {
  return Buffer.from(
    JSON.stringify(['message-body', conversationId, messageId, version, field]),
  );
}

export function encryptMessageBody(
  body: string,
  conversationId: string,
  messageId: string,
): string {
  const { key, version } = activeKey();
  const dataKey = randomBytes(32);
  const wrapped = seal(
    key,
    dataKey,
    messageAad(conversationId, messageId, version, 'key'),
  );
  const sealed = seal(
    dataKey,
    Buffer.from(body, 'utf8'),
    messageAad(conversationId, messageId, version, 'body'),
  );
  return [version, wrapped, sealed].join('.');
}

export function decryptMessageBody(
  value: string,
  conversationId: string,
  messageId: string,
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
      messageAad(conversationId, messageId, version, 'key'),
    );
    return unseal(
      dataKey,
      parts[2],
      messageAad(conversationId, messageId, version, 'body'),
    ).toString('utf8');
  } catch {
    throw new ServiceUnavailableException();
  }
}

export function deriveAssignmentConversationStatus(
  status: JobAssignmentStatus,
): ConversationStatus {
  if (status === 'PAID' || status === 'CANCELLED' || status === 'EXPIRED') {
    return 'READ_ONLY';
  }
  return 'OPEN';
}

export function deriveAppointmentConversationStatus(
  status: AppointmentStatus,
): ConversationStatus {
  if (status === 'REQUESTED' || status === 'CONFIRMED') {
    return 'OPEN';
  }
  return 'READ_ONLY';
}

export function sanitizeMessageText(raw: string): string {
  const cleaned = raw.normalize('NFKC').replace(invisibleChars, '').trim();
  if (
    cleaned.length === 0 ||
    cleaned.length > MESSAGE_MAX_LENGTH ||
    rawHtmlPattern.test(cleaned)
  ) {
    throw new UnprocessableEntityException();
  }
  return cleaned;
}

export interface MessagePosition {
  id: string;
  createdAt: Date;
}

/**
 * Canonical conversation timeline order matches PostgreSQL
 * `(created_at ASC, id ASC)` so same-millisecond messages break ties deterministically.
 */
export function isMessagePositionAfter(
  candidate: MessagePosition,
  anchor: MessagePosition,
): boolean {
  const candidateMs = candidate.createdAt.getTime();
  const anchorMs = anchor.createdAt.getTime();
  if (candidateMs !== anchorMs) {
    return candidateMs > anchorMs;
  }
  return candidate.id.toLowerCase() > anchor.id.toLowerCase();
}

export function encodeMessageCursor(createdAt: Date, id: string): string {
  return Buffer.from(
    JSON.stringify({ c: createdAt.toISOString(), i: id }),
    'utf8',
  ).toString('base64url');
}

export function decodeMessageCursor(raw: string): { createdAt: Date; id: string } {
  try {
    const parsed = JSON.parse(
      Buffer.from(raw, 'base64url').toString('utf8'),
    ) as { c?: unknown; i?: unknown };
    if (
      typeof parsed.c !== 'string' ||
      typeof parsed.i !== 'string' ||
      !uuidPattern.test(parsed.i)
    ) {
      throw new BadRequestException();
    }
    const createdAt = new Date(parsed.c);
    if (!Number.isFinite(createdAt.getTime())) {
      throw new BadRequestException();
    }
    return { createdAt, id: parsed.i };
  } catch {
    throw new BadRequestException();
  }
}
