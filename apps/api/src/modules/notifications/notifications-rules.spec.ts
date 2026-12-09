import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  buildNeutralNotification,
  decodeNotificationCursor,
  encodeNotificationCursor,
} from './notifications-rules.js';

const ENTITY_ID = '11111111-1111-4111-8111-111111111111';

describe('notifications-rules (WBS 5.5)', () => {
  it('builds strictly neutral copy with safe internal paths and zero sensitive terms', () => {
    const types = [
      'MESSAGE_RECEIVED',
      'CONSULTATION_REQUESTED',
      'CONSULTATION_CONFIRMED',
      'CONSULTATION_CANCELLED',
      'CONSULTATION_COMPLETED',
      'KARYA_SUBMISSION_REVIEWED',
      'KARYA_PAYMENT_CLAIMED',
      'KARYA_PAYMENT_CONFIRMED',
      'REPORT_STATUS_UPDATED',
    ] as const;

    for (const type of types) {
      const built = buildNeutralNotification(type, ENTITY_ID);
      expect(built.title.length).toBeGreaterThan(0);
      expect(built.title.length).toBeLessThanOrEqual(120);
      expect(built.body.length).toBeGreaterThan(0);
      expect(built.body.length).toBeLessThanOrEqual(240);
      expect(built.actionHref).toMatch(/^\//);
      const combined = `${built.title} ${built.body}`.toLowerCase();
      expect(combined).not.toMatch(/judi|utang|pinjol|http:\/\/|https:\/\//);
    }
  });

  it('encodes and decodes notification cursors and rejects invalid cursors', () => {
    const at = new Date('2026-12-10T01:00:00.000Z');
    const encoded = encodeNotificationCursor(at, ENTITY_ID);
    const decoded = decodeNotificationCursor(encoded);
    expect(decoded.createdAt.toISOString()).toBe(at.toISOString());
    expect(decoded.id).toBe(ENTITY_ID);

    expect(() => decodeNotificationCursor('not-valid-base64')).toThrow(
      BadRequestException,
    );
  });
});
