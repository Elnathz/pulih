import { UnprocessableEntityException } from '@nestjs/common';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  CONSULTATION_SANDBOX_NOTICE,
  decryptAppointmentNote,
  encryptAppointmentNote,
  resolveSlotReleaseStatus,
  validateSlotWindow,
} from './consultation-rules.js';

const userId = '11111111-1111-4111-8111-111111111111';
const otherUserId = '99999999-9999-4999-8999-999999999999';
const appointmentId = '22222222-2222-4222-8222-222222222222';

beforeAll(() => {
  process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 15).toString('base64');
  process.env.KEY_VERSION = '1';
});

describe('consultation-rules (F06 D-038)', () => {
  it('validates future slot windows between 15 and 180 minutes and rejects past or inverted ranges', () => {
    const now = new Date('2026-12-10T01:00:00.000Z');
    const valid = validateSlotWindow(
      '2026-12-11T03:00:00.000Z',
      '2026-12-11T03:30:00.000Z',
      now,
    );
    expect(valid.startsAt.toISOString()).toBe('2026-12-11T03:00:00.000Z');
    expect(valid.endsAt.toISOString()).toBe('2026-12-11T03:30:00.000Z');

    // Past start rejected
    expect(() =>
      validateSlotWindow(
        '2026-12-09T03:00:00.000Z',
        '2026-12-09T03:30:00.000Z',
        now,
      ),
    ).toThrow(UnprocessableEntityException);

    // Too short (< 15 min) rejected
    expect(() =>
      validateSlotWindow(
        '2026-12-11T03:00:00.000Z',
        '2026-12-11T03:10:00.000Z',
        now,
      ),
    ).toThrow(UnprocessableEntityException);

    // Too long (> 180 min) rejected
    expect(() =>
      validateSlotWindow(
        '2026-12-11T03:00:00.000Z',
        '2026-12-11T07:00:00.000Z',
        now,
      ),
    ).toThrow(UnprocessableEntityException);
  });

  it('releases future cancelled slots back to OPEN and past slots to CLOSED', () => {
    const now = new Date('2026-12-10T01:00:00.000Z');
    expect(
      resolveSlotReleaseStatus(new Date('2026-12-11T01:00:00.000Z'), now),
    ).toBe('OPEN');
    expect(
      resolveSlotReleaseStatus(new Date('2026-12-09T01:00:00.000Z'), now),
    ).toBe('CLOSED');
    expect(CONSULTATION_SANDBOX_NOTICE).toContain('Mode Sandbox');
  });

  it('encrypts and decrypts appointment notes scoped to userId and appointmentId', () => {
    const cipher = encryptAppointmentNote(
      'Ingin membahas jadwal cicilan bulan ini',
      userId,
      appointmentId,
    );
    expect(cipher).not.toContain('cicilan');
    expect(decryptAppointmentNote(cipher, userId, appointmentId)).toBe(
      'Ingin membahas jadwal cicilan bulan ini',
    );
    expect(() => decryptAppointmentNote(cipher, otherUserId, appointmentId)).toThrow();
  });
});
