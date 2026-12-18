-- WBS 5.5 (F13 / TDD 4.2 & 6.2): In-app private neutral notifications
-- Additive migration: pulih_private 56 -> 57 tables, zero runtime DELETE grants, zero sensitive content.

CREATE TYPE pulih_private."NotificationType" AS ENUM (
  'MESSAGE_RECEIVED',
  'CONSULTATION_REQUESTED',
  'CONSULTATION_CONFIRMED',
  'CONSULTATION_CANCELLED',
  'CONSULTATION_COMPLETED',
  'KARYA_SUBMISSION_REVIEWED',
  'KARYA_PAYMENT_CLAIMED',
  'KARYA_PAYMENT_CONFIRMED',
  'REPORT_STATUS_UPDATED'
);

CREATE TABLE pulih_private.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID NOT NULL REFERENCES pulih_private.profiles(id) ON DELETE RESTRICT,
  type pulih_private."NotificationType" NOT NULL,
  entity_type VARCHAR(40) NOT NULL,
  entity_id UUID,
  title VARCHAR(120) NOT NULL,
  body VARCHAR(240) NOT NULL,
  action_href VARCHAR(160),
  read_at TIMESTAMPTZ(3),
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
  CONSTRAINT notifications_title_len_chk CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  CONSTRAINT notifications_body_len_chk CHECK (char_length(btrim(body)) BETWEEN 1 AND 240),
  CONSTRAINT notifications_action_href_rel_chk CHECK (action_href IS NULL OR action_href LIKE '/%')
);

CREATE INDEX notifications_recipient_created_idx
  ON pulih_private.notifications (recipient_id, created_at DESC, id DESC);

CREATE INDEX notifications_recipient_unread_idx
  ON pulih_private.notifications (recipient_id, created_at DESC)
  WHERE read_at IS NULL;

REVOKE ALL ON TABLE pulih_private.notifications FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE pulih_private.notifications TO pulih_runtime;
