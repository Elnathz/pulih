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

type FinanceCryptoDomain = 'finance-note' | 'debt-creditor' | 'payday-note';

function scopedAad(
  domain: FinanceCryptoDomain,
  userId: string,
  entityId: string,
  version: string,
  field: 'key' | 'body',
): Buffer {
  return Buffer.from(JSON.stringify([domain, userId, entityId, version, field]));
}

function encryptScoped(
  domain: FinanceCryptoDomain,
  plaintext: string,
  userId: string,
  entityId: string,
): string {
  const { key, version } = activeKey();
  const dataKey = randomBytes(32);
  const wrapped = seal(
    key,
    dataKey,
    scopedAad(domain, userId, entityId, version, 'key'),
  );
  const body = seal(
    dataKey,
    Buffer.from(plaintext, 'utf8'),
    scopedAad(domain, userId, entityId, version, 'body'),
  );
  return [version, wrapped, body].join('.');
}

function decryptScoped(
  domain: FinanceCryptoDomain,
  value: string,
  userId: string,
  entityId: string,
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
      scopedAad(domain, userId, entityId, version, 'key'),
    );
    return unseal(
      dataKey,
      parts[2],
      scopedAad(domain, userId, entityId, version, 'body'),
    ).toString('utf8');
  } catch {
    throw new ServiceUnavailableException();
  }
}

export function encryptFinanceNote(
  note: string,
  userId: string,
  transactionId: string,
): string {
  return encryptScoped('finance-note', note, userId, transactionId);
}

export function decryptFinanceNote(
  value: string,
  userId: string,
  transactionId: string,
): string {
  return decryptScoped('finance-note', value, userId, transactionId);
}

export function encryptDebtCreditorAlias(
  alias: string,
  userId: string,
  debtId: string,
): string {
  return encryptScoped('debt-creditor', alias, userId, debtId);
}

export function decryptDebtCreditorAlias(
  value: string,
  userId: string,
  debtId: string,
): string {
  return decryptScoped('debt-creditor', value, userId, debtId);
}

export function encryptPaydayNote(
  note: string,
  userId: string,
  planId: string,
): string {
  return encryptScoped('payday-note', note, userId, planId);
}

export function decryptPaydayNote(
  value: string,
  userId: string,
  planId: string,
): string {
  return decryptScoped('payday-note', value, userId, planId);
}

export function financeRequestHash(parts: readonly unknown[]): string {
  const { key } = activeKey();
  return createHmac('sha256', key)
    .update('pulih:finance:idempotency:v1\0')
    .update(JSON.stringify(parts))
    .digest('hex');
}
