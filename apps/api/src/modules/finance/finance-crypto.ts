import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from 'node:crypto';
import { ServiceUnavailableException } from '@nestjs/common';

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

function noteScope(
  userId: string,
  transactionId: string,
  version: string,
  field: 'key' | 'body',
): Buffer {
  return Buffer.from(
    JSON.stringify(['finance-note', userId, transactionId, version, field]),
  );
}

export function encryptFinanceNote(
  note: string,
  userId: string,
  transactionId: string,
): string {
  const { key, version } = activeKey();
  const noteKey = randomBytes(32);
  const wrapped = seal(
    key,
    noteKey,
    noteScope(userId, transactionId, version, 'key'),
  );
  const body = seal(
    noteKey,
    Buffer.from(note, 'utf8'),
    noteScope(userId, transactionId, version, 'body'),
  );
  return [version, wrapped, body].join('.');
}

export function decryptFinanceNote(
  value: string,
  userId: string,
  transactionId: string,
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
      noteScope(userId, transactionId, version, 'key'),
    );
    return unseal(
      noteKey,
      parts[2],
      noteScope(userId, transactionId, version, 'body'),
    ).toString('utf8');
  } catch {
    throw new ServiceUnavailableException();
  }
}

export function financeRequestHash(parts: readonly unknown[]): string {
  const { key } = activeKey();
  return createHmac('sha256', key)
    .update('pulih:finance:idempotency:v1\0')
    .update(JSON.stringify(parts))
    .digest('hex');
}
