import { ValidationPipe } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { RecordConsentDto } from './record-consent.dto.js';

const pipe = new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true });
const metadata = { type: 'body' as const, metatype: RecordConsentDto, data: undefined };
const valid = { purpose: 'privacy', version: 'v1.0', granted: true, consentId: '44444444-4444-4444-8444-444444444444' };

describe('RecordConsentDto', () => {
  it('accepts an approved purpose and a bounded version identifier', async () => {
    await expect(pipe.transform(valid, metadata)).resolves.toMatchObject(valid);
  });

  it('requires a consent ID for revocation', async () => {
    await expect(pipe.transform({ ...valid, granted: false, consentId: undefined }, metadata)).rejects.toMatchObject({ status: 400 });
    await expect(pipe.transform({ ...valid, granted: false, consentId: '44444444-4444-4444-8444-444444444444' }, metadata)).resolves.toBeDefined();
  });

  it.each([
    { ...valid, purpose: 'unexpected' }, { ...valid, version: '' }, { ...valid, version: 'a'.repeat(65) },
    { ...valid, granted: 'true' }, { ...valid, userId: '11111111-1111-4111-8111-111111111111' },
    { ...valid, role: 'ADMIN' },
  ])('rejects invalid, unknown, and client-supplied ownership fields', async (input) => {
    await expect(pipe.transform(input, metadata)).rejects.toMatchObject({ status: 400 });
  });
});
