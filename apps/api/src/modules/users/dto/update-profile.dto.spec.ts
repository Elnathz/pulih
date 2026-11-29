import { ValidationPipe } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { UpdateProfileDto } from './update-profile.dto.js';

const pipe = new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true });
const metadata = { type: 'body' as const, metatype: UpdateProfileDto, data: undefined };

describe('UpdateProfileDto', () => {
  it('accepts an allowed profile field', async () => {
    await expect(pipe.transform({ timezone: 'Asia/Jakarta' }, metadata)).resolves.toMatchObject({ timezone: 'Asia/Jakarta' });
  });

  it.each([
    { role: 'ADMIN' }, { userId: '11111111-1111-4111-8111-111111111111' },
    { username: null }, { username: '   ' }, { timezone: null }, { timezone: 'Not/A_Real_Zone' },
  ])('rejects unknown or invalid fields', async (input) => {
    await expect(pipe.transform(input, metadata)).rejects.toMatchObject({ status: 400 });
  });
});
