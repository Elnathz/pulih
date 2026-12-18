// Pure helpers for the scoped messaging socket (TDD 5.5, D-039).
// No Nest or database imports so the rules stay unit-testable.

export const MESSAGING_SOCKET_PATH = '/socket.io';
export const MESSAGING_SOCKET_MAX_CONNECTIONS_PER_USER = 10;
// A handshake reservation that never becomes a connection expires after this.
export const MESSAGING_SOCKET_RESERVATION_TTL_MS = 10_000;
export const MESSAGING_SOCKET_MAX_JOIN_ATTEMPTS_PER_WINDOW = 20;
export const MESSAGING_SOCKET_JOIN_WINDOW_MS = 60_000;
export const MESSAGING_SOCKET_ROOM_PREFIX = 'conversation:';
// A poison outbox row (for example an unreadable ciphertext) must not block the
// batch forever, so it is dropped as published after this many failures.
export const MESSAGING_OUTBOX_MAX_ATTEMPTS = 5;

export function shouldDropOutboxRow(attemptsAfterFailure: number): boolean {
  return attemptsAfterFailure >= MESSAGING_OUTBOX_MAX_ATTEMPTS;
}
export const MESSAGING_SOCKET_ROLES: readonly string[] = [
  'USER',
  'PARTNER',
  'PROFESSIONAL',
];

// Kept in sync with packages/contracts/src/socket.ts. The API intentionally
// does not import runtime values from the contracts package: every existing
// import there is type-only, and contracts is built separately.
export const MESSAGING_SOCKET_EVENT_NAMES = {
  join: 'conversation:join',
  leave: 'conversation:leave',
  messageNew: 'message:new',
  messageChanged: 'message:changed',
  messageRead: 'message:read',
} as const;

// Generous ceiling for a JWT in `handshake.auth.token`.
const MAX_TOKEN_LENGTH = 4096;
const MAX_TIMEOUT_MS = 2_147_483_647;
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Browser handshakes always carry an Origin. A missing Origin means a
 * non-browser client (server-side tests, native app), which has no ambient
 * cookie to abuse, so it is allowed. A present Origin must be allowlisted.
 */
export function isOriginAllowed(
  origin: string | undefined,
  allowedOrigins: readonly string[],
): boolean {
  if (origin === undefined) return true;
  return allowedOrigins.includes(origin);
}

export function hasMessagingRole(roles: readonly string[]): boolean {
  return roles.some((role) => MESSAGING_SOCKET_ROLES.includes(role));
}

export function readHandshakeToken(auth: unknown): string | null {
  if (typeof auth !== 'object' || auth === null) return null;
  const token = (auth as { token?: unknown }).token;
  if (typeof token !== 'string') return null;
  const trimmed = token.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_TOKEN_LENGTH) return null;
  return trimmed;
}

export function isConversationId(value: unknown): value is string {
  return typeof value === 'string' && uuidPattern.test(value);
}

export function readConversationId(payload: unknown): string | null {
  if (typeof payload !== 'object' || payload === null) return null;
  const conversationId = (payload as { conversationId?: unknown }).conversationId;
  return isConversationId(conversationId) ? conversationId : null;
}

export function conversationRoom(conversationId: string): string {
  return `${MESSAGING_SOCKET_ROOM_PREFIX}${conversationId}`;
}

/**
 * `setTimeout` silently fires immediately for delays above 2^31-1 ms, so clamp.
 * An expiry in the past disconnects on the next tick.
 */
export function computeExpiryDelayMs(
  expiresAtMs: number,
  nowMs: number,
): number {
  if (!Number.isFinite(expiresAtMs)) return 0;
  return Math.min(Math.max(expiresAtMs - nowMs, 0), MAX_TIMEOUT_MS);
}

export class JoinAttemptLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
  ) {}

  allow(key: string, now = Date.now()): boolean {
    const cutoff = now - this.windowMs;
    const recent = (this.hits.get(key) ?? []).filter((at) => at > cutoff);
    if (recent.length >= this.max) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    return true;
  }

  clear(key: string): void {
    this.hits.delete(key);
  }
}
