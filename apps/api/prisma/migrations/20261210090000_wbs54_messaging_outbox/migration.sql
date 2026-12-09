-- WBS 5.4 (F13 / TDD 5.5 / D-039): transactional outbox for scoped messaging events
-- Additive migration: pulih_private 57 -> 58 tables, zero runtime DELETE grants.
-- The outbox stores identifiers only. Message bodies stay encrypted in messages.

CREATE TYPE pulih_private."MessagingOutboxEvent" AS ENUM ('MESSAGE_NEW');

CREATE TABLE pulih_private.messaging_outbox (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES pulih_private.conversations(id) ON DELETE RESTRICT,
  message_id UUID NOT NULL REFERENCES pulih_private.messages(id) ON DELETE RESTRICT,
  event_type pulih_private."MessagingOutboxEvent" NOT NULL DEFAULT 'MESSAGE_NEW',
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
  published_at TIMESTAMPTZ(3),
  CONSTRAINT messaging_outbox_attempts_chk CHECK (attempts >= 0),
  CONSTRAINT messaging_outbox_message_id_event_type_key UNIQUE (message_id, event_type)
);

CREATE INDEX messaging_outbox_pending_idx
  ON pulih_private.messaging_outbox (created_at ASC, id ASC)
  WHERE published_at IS NULL;

REVOKE ALL ON TABLE pulih_private.messaging_outbox FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE pulih_private.messaging_outbox TO pulih_runtime;
