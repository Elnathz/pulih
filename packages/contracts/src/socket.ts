// Socket.IO contract for scoped messaging (TDD 5.5, D-039).
// REST stays authoritative: socket events are hints and clients refetch history
// through the authorized REST endpoints on connect, reconnect, or stale state.

export const MESSAGING_SOCKET_EVENTS = {
  join: 'conversation:join',
  leave: 'conversation:leave',
  messageNew: 'message:new',
  messageRead: 'message:read',
  messageChanged: 'message:changed',
} as const;

export const MESSAGING_SOCKET_ERRORS = {
  unauthorized: 'UNAUTHORIZED',
  notFound: 'NOT_FOUND',
  rateLimited: 'RATE_LIMITED',
  tooManyConnections: 'TOO_MANY_CONNECTIONS',
} as const;

export type MessagingSocketErrorCode =
  (typeof MESSAGING_SOCKET_ERRORS)[keyof typeof MESSAGING_SOCKET_ERRORS];

export interface MessagingJoinPayload {
  conversationId: string;
}

export type MessagingJoinAck =
  | { ok: true }
  | { ok: false; code: MessagingSocketErrorCode };

/**
 * Full authorized DTO. `isMine` is intentionally absent: every socket in the
 * room gets the same frame, so the client derives it from `senderId`.
 */
export interface MessagingMessageNewEvent {
  id: string;
  conversationId: string;
  senderId: string;
  senderUsername: string;
  clientMessageId: string;
  text: string;
  createdAt: string;
  photo?: { mimeType: 'image/jpeg' | 'image/png' };
}

export interface MessagingMessageChangedEvent {
  conversationId: string;
  messageId: string;
}

export interface MessagingMessageReadEvent {
  conversationId: string;
  userId: string;
  lastReadMessageId: string;
  readAt: string;
}
