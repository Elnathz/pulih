import { ValidationPipe } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { BootstrapProfileDto } from './bootstrap-profile.dto.js';

const pipe = new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true });
const metadata = { type: 'body' as const, metatype: BootstrapProfileDto, data: undefined };
const valid = { username: 'samaran', timezone: 'Asia/Jakarta', adultConsent: true };

describe('BootstrapProfileDto', () => {
  it('accepts valid onboarding data', async () => {
    await expect(pipe.transform(valid, metadata)).resolves.toMatchObject(valid);
  });

  it.each([
    { ...valid, username: ' '.repeat(4) },
    { ...valid, username: 'a'.repeat(33) },
    { ...valid, timezone: 'Not/A_Real_Zone' },
    { ...valid, adultConsent: false },
    { ...valid, role: 'ADMIN' },
    { ...valid, userId: '11111111-1111-4111-8111-111111111111' },
  ])('rejects invalid or unapproved fields', async (input) => {
    await expect(pipe.transform(input, metadata)).rejects.toMatchObject({ status: 400 });
  });
});
