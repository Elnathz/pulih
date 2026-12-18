ALTER TABLE pulih_private.messages
  ADD COLUMN edited_at TIMESTAMPTZ(3),
  ADD COLUMN photo_object_key TEXT,
  ADD COLUMN photo_mime_type TEXT,
  ADD CONSTRAINT messages_photo_fields_chk CHECK (
    (photo_object_key IS NULL AND photo_mime_type IS NULL)
    OR (photo_object_key IS NOT NULL AND photo_mime_type IS NOT NULL
        AND photo_mime_type IN ('image/jpeg', 'image/png'))
  );

ALTER TYPE pulih_private."MessagingOutboxEvent" ADD VALUE 'MESSAGE_CHANGED';

ALTER TABLE pulih_private.messaging_outbox
  DROP CONSTRAINT messaging_outbox_message_id_event_type_key;
CREATE UNIQUE INDEX messaging_outbox_one_new_event_idx
  ON pulih_private.messaging_outbox (message_id) WHERE event_type = 'MESSAGE_NEW';
CREATE INDEX messaging_outbox_message_id_event_type_idx
  ON pulih_private.messaging_outbox (message_id, event_type);
