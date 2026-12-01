import { ServiceUnavailableException } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { decryptCheckinNote, encryptCheckinNote } from './recovery-note.js';

describe('encrypted Nyala notes', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('uses a fresh envelope and binds it to the person, date and key version', () => {
    vi.stubEnv('APP_ENCRYPTION_KEY', Buffer.alloc(32, 21).toString('base64'));
    vi.stubEnv('KEY_VERSION', '1');
    const note = 'Catatan fiktif aman.';
    const value = encryptCheckinNote(note, 'owner', '2026-12-01');
    expect(value).not.toBe(encryptCheckinNote(note, 'owner', '2026-12-01'));
    expect(decryptCheckinNote(value, 'owner', '2026-12-01')).toBe(note);
    expect(() => decryptCheckinNote(value, 'other', '2026-12-01')).toThrow(
      ServiceUnavailableException,
    );
    expect(() => decryptCheckinNote(value, 'owner', '2026-12-02')).toThrow(
      ServiceUnavailableException,
    );
    vi.stubEnv('KEY_VERSION', '2');
    expect(() => decryptCheckinNote(value, 'owner', '2026-12-01')).toThrow(
      ServiceUnavailableException,
    );
  });
});
