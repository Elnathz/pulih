import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'node:crypto';
import {
  BadRequestException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';

const invisibleChars = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD]/g;
const rawMarkupPattern = /[<>]|\]\s*\(|\]\s*:\s*/;
const urlPattern =
  /(?:(?:https?|hxxps?)\s*:\s*\/\/|h\s*t\s*t\s*p\s*s?\s*:\s*\/\/|www\s*\.\s*[a-z0-9]|(?:wa|t)\s*\.\s*me\s*\/|bit\s*\.\s*ly\s*\/|tinyurl\s*\.\s*com\s*\/|\b[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.|\s+\.\s+)(?:com|id|net|org|co|io|xyz|vip|bet|site|online|info|me|gg|link|app|click|shop|top)(?:\/|\b))/i;
const phonePattern =
  /(?:(?<!\d)(?:\+62|62|0)\s*8[\d\s.-]{7,13}(?!\d)|(?<!\d)(?:\+?\d[\s.-]*){9,15}(?!\d))/;
const contactHandlePattern =
  /(?:^|[\s(])@[a-z0-9_]{4,}\b|\b(?:wa|whatsapp|tele|telegram|wechat)\s*[:.]?\s*(?:\+?\d|@|[a-z0-9_]{4,})/i;
const gamblingPromoPattern =
  /\b(?:bonus\s+deposit|slot\s+gacor|link\s+alternatif|maxwin\s+hari\s+ini|daftar\s+jp|joki\s+balik\s+modal|situs\s+gacor)\b/i;

export function sanitizeCommunityText(raw: string, maxLength: number): string {
  const normalized = raw
    .normalize('NFKC')
    .replace(invisibleChars, '')
    .replace(/\r\n?/g, '\n')
    .trim();

  if (
    normalized.length === 0 ||
    normalized.length > maxLength ||
    normalized.includes('\u0000')
  ) {
    throw new UnprocessableEntityException();
  }

  if (
    rawMarkupPattern.test(normalized) ||
    urlPattern.test(normalized) ||
    phonePattern.test(normalized) ||
    contactHandlePattern.test(normalized) ||
    gamblingPromoPattern.test(normalized)
  ) {
    throw new UnprocessableEntityException();
  }

  return normalized;
}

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

function reportNoteScope(
  reporterId: string,
  reportId: string,
  version: string,
  field: 'key' | 'body',
): Buffer {
  return Buffer.from(
    JSON.stringify(['report-note', reporterId, reportId, version, field]),
  );
}

export function encryptReportNote(
  note: string,
  reporterId: string,
  reportId: string,
): string {
  const { key, version } = activeKey();
  const noteKey = randomBytes(32);
  const wrapped = seal(
    key,
    noteKey,
    reportNoteScope(reporterId, reportId, version, 'key'),
  );
  const body = seal(
    noteKey,
    Buffer.from(note, 'utf8'),
    reportNoteScope(reporterId, reportId, version, 'body'),
  );
  return [version, wrapped, body].join('.');
}

export function decryptReportNote(
  value: string,
  reporterId: string,
  reportId: string,
): string {
  const { key, version } = activeKey();
  try {
    const parts = value.split('.');
    if (parts.length !== 3 || parts[0] !== version) {
      throw new ServiceUnavailableException();
    }
    const noteKey = unseal(
      key,
      parts[1],
      reportNoteScope(reporterId, reportId, version, 'key'),
    );
    return unseal(
      noteKey,
      parts[2],
      reportNoteScope(reporterId, reportId, version, 'body'),
    ).toString('utf8');
  } catch {
    throw new ServiceUnavailableException();
  }
}

export function communityRequestHash(
  operation: string,
  payload: unknown,
): string {
  return createHash('sha256')
    .update(`pulih:${operation}:v1\0`)
    .update(JSON.stringify(payload))
    .digest('hex');
}

export interface CommunityCursor {
  createdAt: Date;
  id: string;
}

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function encodeCommunityCursor(cursor: CommunityCursor): string {
  return Buffer.from(
    JSON.stringify({
      createdAt: cursor.createdAt.toISOString(),
      id: cursor.id,
    }),
    'utf8',
  ).toString('base64url');
}

export function decodeCommunityCursor(raw: string): CommunityCursor {
  try {
    const parsed = JSON.parse(
      Buffer.from(raw, 'base64url').toString('utf8'),
    ) as { createdAt?: unknown; id?: unknown };
    if (
      typeof parsed.createdAt !== 'string' ||
      typeof parsed.id !== 'string' ||
      !uuidPattern.test(parsed.id)
    ) {
      throw new BadRequestException();
    }
    const createdAt = new Date(parsed.createdAt);
    if (Number.isNaN(createdAt.getTime())) throw new BadRequestException();
    return { createdAt, id: parsed.id };
  } catch {
    throw new BadRequestException();
  }
}
