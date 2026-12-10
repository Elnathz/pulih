import { UnprocessableEntityException } from '@nestjs/common';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  decryptMessageBody,
  deriveAppointmentConversationStatus,
  deriveAssignmentConversationStatus,
  encryptMessageBody,
  isMessagePositionAfter,
  sanitizeMessageText,
} from './messaging-rules.js';

const conversationId = '11111111-1111-4111-8111-111111111111';
const otherConversationId = '99999999-9999-4999-8999-999999999999';
const messageId = '22222222-2222-4222-8222-222222222222';

beforeAll(() => {
  process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 17).toString('base64');
  process.env.KEY_VERSION = '1';
});

describe('messaging-rules (F13 D-038)', () => {
  it('derives read-only status when Karya assignment is PAID/CANCELLED/EXPIRED and keeps OPEN when active or DISPUTED', () => {
    expect(deriveAssignmentConversationStatus('ASSIGNED')).toBe('OPEN');
    expect(deriveAssignmentConversationStatus('IN_PROGRESS')).toBe('OPEN');
    expect(deriveAssignmentConversationStatus('DISPUTED')).toBe('OPEN');
    expect(deriveAssignmentConversationStatus('PAID')).toBe('READ_ONLY');
    expect(deriveAssignmentConversationStatus('CANCELLED')).toBe('READ_ONLY');
    expect(deriveAssignmentConversationStatus('EXPIRED')).toBe('READ_ONLY');
  });

  it('derives consultation conversation writeability strictly for active bookings', () => {
    expect(deriveAppointmentConversationStatus('CONFIRMED')).toBe('OPEN');
    expect(deriveAppointmentConversationStatus('REQUESTED')).toBe('OPEN');
    expect(deriveAppointmentConversationStatus('COMPLETED')).toBe('READ_ONLY');
    expect(deriveAppointmentConversationStatus('CANCELLED')).toBe('READ_ONLY');
    expect(deriveAppointmentConversationStatus('REJECTED')).toBe('READ_ONLY');
  });

  it('sanitizes plain text messages and rejects raw HTML or blank payloads', () => {
    expect(sanitizeMessageText('  Apakah format hasil berupa CSV?  ')).toBe(
      'Apakah format hasil berupa CSV?',
    );
    expect(() => sanitizeMessageText('   ')).toThrow(UnprocessableEntityException);
    expect(() => sanitizeMessageText('<script>alert(1)</script>')).toThrow(
      UnprocessableEntityException,
    );
  });

  it('encrypts and decrypts message bodies scoped to conversationId and messageId', () => {
    const cipher = encryptMessageBody(
      'Draft pertama sudah saya unggah.',
      conversationId,
      messageId,
    );
    expect(cipher).not.toContain('Draft');
    expect(decryptMessageBody(cipher, conversationId, messageId)).toBe(
      'Draft pertama sudah saya unggah.',
    );
    expect(() =>
      decryptMessageBody(cipher, otherConversationId, messageId),
    ).toThrow();
  });

  it('orders message positions deterministically by (createdAt, id)', () => {
    const earlier = new Date('2026-12-10T01:00:00.000Z');
    const later = new Date('2026-12-10T02:00:00.000Z');
    const idLow = '10000000-0000-4000-8000-000000000001';
    const idHigh = '90000000-0000-4000-8000-000000000009';

    expect(
      isMessagePositionAfter(
        { id: idLow, createdAt: later },
        { id: idHigh, createdAt: earlier },
      ),
    ).toBe(true);
    expect(
      isMessagePositionAfter(
        { id: idHigh, createdAt: earlier },
        { id: idLow, createdAt: later },
      ),
    ).toBe(false);
    expect(
      isMessagePositionAfter(
        { id: idHigh, createdAt: earlier },
        { id: idLow, createdAt: earlier },
      ),
    ).toBe(true);
    expect(
      isMessagePositionAfter(
        { id: idLow, createdAt: earlier },
        { id: idHigh, createdAt: earlier },
      ),
    ).toBe(false);
    expect(
      isMessagePositionAfter(
        { id: idLow, createdAt: earlier },
        { id: idLow, createdAt: earlier },
      ),
    ).toBe(false);
  });
});
