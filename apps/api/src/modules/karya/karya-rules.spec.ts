import { UnprocessableEntityException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  assertFundingPublishInvariant,
  parseRewardIdr,
  sanitizeKaryaText,
} from './karya-rules.js';

describe('Karya domain rules (WBS 4.1 / F04)', () => {
  it('parses integer IDR strings without floating point and rejects invalid amounts', () => {
    expect(parseRewardIdr('0')).toBe(0n);
    expect(parseRewardIdr('20000')).toBe(20000n);
    expect(parseRewardIdr('1500000')).toBe(1500000n);

    for (const invalid of ['-1000', '50000.5', 'Rp50000', '', '10000000000000']) {
      expect(() => parseRewardIdr(invalid)).toThrow(UnprocessableEntityException);
    }
  });

  it('allows legitimate job descriptions and rejects deposits, fake reviews, gambling promos, or forced confessions', () => {
    const valid =
      'Menulis 20 deskripsi produk UMKM sesuai panduan singkat. Pembayaran Rp20.000 dikirim langsung melalui transfer bank maksimal 3 hari kerja setelah hasil disetujui.';
    expect(sanitizeKaryaText(valid, 10, 1000)).toBe(valid);

    const prohibited = [
      'Pekerja wajib deposit dulu Rp50.000 sebelum mulai tugas.',
      'Ada biaya pendaftaran untuk aktivasi akun mitra.',
      'Program referral berbayar ajak teman daftar.',
      'Tugas membuat review palsu bintang 5 di marketplace.',
      'Promosi link alternatif slot gacor untuk media sosial.',
      'Video wajib mengaku pernah berjudi secara terbuka dengan wajah jelas.',
      '<script>alert(1)</script> deskripsi kerja.',
    ];
    for (const bad of prohibited) {
      expect(() => sanitizeKaryaText(bad, 5, 1000)).toThrow(
        UnprocessableEntityException,
      );
    }
  });

  it('enforces sandbox vs live funding invariants on publish', () => {
    expect(() =>
      assertFundingPublishInvariant(true, true, 'SANDBOX_FUNDED'),
    ).not.toThrow();
    expect(() =>
      assertFundingPublishInvariant(true, false, 'SANDBOX_FUNDED'),
    ).not.toThrow();
    expect(() =>
      assertFundingPublishInvariant(false, false, 'CONFIRMED'),
    ).not.toThrow();

    expect(() =>
      assertFundingPublishInvariant(true, true, 'UNFUNDED'),
    ).toThrow(UnprocessableEntityException);
    expect(() =>
      assertFundingPublishInvariant(true, true, 'CONFIRMED'),
    ).toThrow(UnprocessableEntityException);
    expect(() =>
      assertFundingPublishInvariant(false, false, 'SANDBOX_FUNDED'),
    ).toThrow(UnprocessableEntityException);
    expect(() =>
      assertFundingPublishInvariant(false, true, 'CONFIRMED'),
    ).toThrow(UnprocessableEntityException);
  });
});
