import { describe, expect, it } from 'vitest';
import {
  JoinAttemptLimiter,
  MESSAGING_OUTBOX_MAX_ATTEMPTS,
  computeExpiryDelayMs,
  conversationRoom,
  hasMessagingRole,
  isOriginAllowed,
  readConversationId,
  readHandshakeToken,
  shouldDropOutboxRow,
} from './messaging-socket-rules.js';

const CONVERSATION_ID = 'f1300001-0000-4000-8000-000000000001';

describe('messaging socket rules (TDD 5.5, D-039)', () => {
  it('allows only allowlisted origins, and non-browser clients with no Origin', () => {
    const allowed = ['https://pulih.example'];
    expect(isOriginAllowed(undefined, allowed)).toBe(true);
    expect(isOriginAllowed('https://pulih.example', allowed)).toBe(true);
    expect(isOriginAllowed('https://evil.example', allowed)).toBe(false);
    // Default deny: an empty allowlist closes every browser origin.
    expect(isOriginAllowed('https://pulih.example', [])).toBe(false);
  });

  it('requires a messaging role', () => {
    expect(hasMessagingRole(['USER'])).toBe(true);
    expect(hasMessagingRole(['PARTNER'])).toBe(true);
    expect(hasMessagingRole(['PROFESSIONAL'])).toBe(true);
    expect(hasMessagingRole(['MODERATOR'])).toBe(false);
    expect(hasMessagingRole([])).toBe(false);
  });

  it('reads the handshake token from auth only', () => {
    expect(readHandshakeToken({ token: '  abc.def.ghi  ' })).toBe('abc.def.ghi');
    expect(readHandshakeToken({ token: '' })).toBeNull();
    expect(readHandshakeToken({ token: '   ' })).toBeNull();
    expect(readHandshakeToken({ token: 42 })).toBeNull();
    expect(readHandshakeToken({})).toBeNull();
    expect(readHandshakeToken(null)).toBeNull();
    expect(readHandshakeToken('token')).toBeNull();
    expect(readHandshakeToken({ token: 'a'.repeat(4097) })).toBeNull();
  });

  it('rejects anything that is not a UUID conversation id', () => {
    expect(readConversationId({ conversationId: CONVERSATION_ID })).toBe(
      CONVERSATION_ID,
    );
    expect(readConversationId({ conversationId: '../../etc/passwd' })).toBeNull();
    expect(readConversationId({ conversationId: 1 })).toBeNull();
    expect(readConversationId({})).toBeNull();
    expect(readConversationId(null)).toBeNull();
    expect(conversationRoom(CONVERSATION_ID)).toBe(
      `conversation:${CONVERSATION_ID}`,
    );
  });

  it('clamps the expiry timer so setTimeout cannot fire immediately', () => {
    const now = 1_000_000;
    expect(computeExpiryDelayMs(now + 5_000, now)).toBe(5_000);
    expect(computeExpiryDelayMs(now - 5_000, now)).toBe(0);
    expect(computeExpiryDelayMs(Number.NaN, now)).toBe(0);
    expect(computeExpiryDelayMs(Number.POSITIVE_INFINITY, now)).toBe(0);
    expect(computeExpiryDelayMs(now + 3_000_000_000, now)).toBe(2_147_483_647);
  });

  it('limits join attempts per window', () => {
    const limiter = new JoinAttemptLimiter(2, 1_000);
    expect(limiter.allow('socket-1', 0)).toBe(true);
    expect(limiter.allow('socket-1', 100)).toBe(true);
    expect(limiter.allow('socket-1', 200)).toBe(false);
    // Another socket keeps its own bucket.
    expect(limiter.allow('socket-2', 200)).toBe(true);
    // Once the window slides past the old hits, the same socket is allowed again.
    expect(limiter.allow('socket-1', 1_001)).toBe(true);
  });

  it('clears the bucket on disconnect', () => {
    const limiter = new JoinAttemptLimiter(1, 1_000);
    expect(limiter.allow('socket-1', 0)).toBe(true);
    expect(limiter.allow('socket-1', 1)).toBe(false);
    limiter.clear('socket-1');
    expect(limiter.allow('socket-1', 2)).toBe(true);
  });

  it('drops a poison outbox row after the failure ceiling', () => {
    expect(shouldDropOutboxRow(1)).toBe(false);
    expect(shouldDropOutboxRow(MESSAGING_OUTBOX_MAX_ATTEMPTS - 1)).toBe(false);
    expect(shouldDropOutboxRow(MESSAGING_OUTBOX_MAX_ATTEMPTS)).toBe(true);
    expect(shouldDropOutboxRow(MESSAGING_OUTBOX_MAX_ATTEMPTS + 1)).toBe(true);
  });
});
