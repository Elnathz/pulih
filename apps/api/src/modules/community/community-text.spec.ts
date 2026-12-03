import { UnprocessableEntityException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  decryptReportNote,
  encryptReportNote,
  sanitizeCommunityText,
} from './community-text.js';

describe('community text sanitizer and filter (WBS 3.1 / F02)', () => {
  it('allows honest recovery stories, ordinary numbers, and short hotline numbers like 119', () => {
    const story =
      'Hari ke-14 berhenti dari kebiasaan lama. Dulu sempat rugi Rp50.000 per hari karena slot, sekarang fokus kerja dan kalau berat aku baca panduan atau kontak layanan 119.';
    expect(sanitizeCommunityText(story, 1000)).toBe(story);
  });

  it('normalizes NFKC and strips zero-width characters before validating', () => {
    const clean = sanitizeCommunityText('Semangat\u200B hari ini\uFEFF!', 500);
    expect(clean).toBe('Semangat hari ini!');

    expect(() =>
      sanitizeCommunityText('Cek h\u200Bttps://promo.example.test sekarang', 1000),
    ).toThrow(UnprocessableEntityException);

    expect(() =>
      sanitizeCommunityText('Hubungi ０８１２３４５６７８９０ ya', 1000),
    ).toThrow(UnprocessableEntityException);
  });

  it.each([
    'Kunjungi https://example.test/daftar',
    'Buka www.contoh-situs.com sekarang',
    'Daftar di maincepat.id hari ini',
    'Chat wa.me/6281234567890 buat info',
    'Gabung t.me/komunitas_taruhan',
    'Hubungi WA 0812-3456-7890',
    'Kontak +62 812 3456 7890 langsung',
    'DM telegram @admin_gacor sekarang',
    'Klaim bonus deposit new member hari ini',
    'Ada link alternatif anti blokir',
    'Cek hxxps://promo.example.test sekarang',
    'Klik bit . ly / promo123 sekarang',
    'Hubungi wa . me / 6281234567890',
    'Main di situsgacor . bet hari ini',
    'Akses h t t p s : // contoh.com',
    '<b>Teks HTML mentah</b>',
    'Lihat [tautan ini](https://example.test)',
  ])('rejects prohibited URL, contact, HTML, or promo text: %s', (input) => {
    expect(() => sanitizeCommunityText(input, 1000)).toThrow(
      UnprocessableEntityException,
    );
  });

  it('does not false-positive on normal decimal numbers or sentence punctuation', () => {
    const safe =
      'Hari ini selesai bab 1.2 dan 3.5 jam kerja. Target tabungan bulan ini Rp1.500.000, kalau butuh bantuan ada 119.';
    expect(sanitizeCommunityText(safe, 1000)).toBe(safe);
  });

  it('enforces non-empty text and max length bounds', () => {
    expect(() => sanitizeCommunityText('   \u200B  ', 500)).toThrow(
      UnprocessableEntityException,
    );
    expect(() => sanitizeCommunityText('a'.repeat(501), 500)).toThrow(
      UnprocessableEntityException,
    );
    expect(sanitizeCommunityText('a'.repeat(500), 500)).toHaveLength(500);
  });
});

describe('content report note encryption', () => {
  beforeEach(() => {
    vi.stubEnv(
      'APP_ENCRYPTION_KEY',
      Buffer.alloc(32, 7).toString('base64'),
    );
    vi.stubEnv('KEY_VERSION', '1');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('encrypts and decrypts report notes scoped to reporter and report ID', () => {
    const reporterId = '11111111-1111-4111-8111-111111111111';
    const reportId = '22222222-2222-4222-8222-222222222222';
    const ciphertext = encryptReportNote('Catatan laporan sintetis', reporterId, reportId);
    expect(ciphertext).not.toContain('Catatan laporan sintetis');
    expect(decryptReportNote(ciphertext, reporterId, reportId)).toBe(
      'Catatan laporan sintetis',
    );
    expect(() =>
      decryptReportNote(ciphertext, reporterId, '33333333-3333-4333-8333-333333333333'),
    ).toThrow();
  });
});
