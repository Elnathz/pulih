import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  assertNoRawHtml,
  buildSafeSummary,
  canTransitionReportStatus,
  computeTargetHash,
  decryptReportField,
  defangTargetForDisplay,
  encryptReportField,
  generateGuestTrackingToken,
  hashGuestTrackingToken,
  normalizeReportTarget,
  resolveOfficialChannel,
  verifyGuestTrackingToken,
} from './reporting-rules.js';

describe('reporting-rules (F08 Lapor Judol)', () => {
  const prevEncKey = process.env.APP_ENCRYPTION_KEY;
  const prevHmacKey = process.env.REPORT_HMAC_KEY;
  const prevKeyVersion = process.env.KEY_VERSION;

  beforeEach(() => {
    process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString('base64');
    process.env.REPORT_HMAC_KEY = Buffer.alloc(32, 13).toString('base64');
    process.env.KEY_VERSION = '1';
  });

  afterEach(() => {
    if (prevEncKey === undefined) delete process.env.APP_ENCRYPTION_KEY;
    else process.env.APP_ENCRYPTION_KEY = prevEncKey;
    if (prevHmacKey === undefined) delete process.env.REPORT_HMAC_KEY;
    else process.env.REPORT_HMAC_KEY = prevHmacKey;
    if (prevKeyVersion === undefined) delete process.env.KEY_VERSION;
    else process.env.KEY_VERSION = prevKeyVersion;
  });

  it('normalizes SITE_URL targets by lowercasing hostname, stripping fragment and tracking params, and sorting remaining params', () => {
    const a = normalizeReportTarget(
      'SITE_URL',
      '  HTTPS://Slot-Example.COM:443/promo/?utm_source=ig&b=2&fbclid=xyz&a=1#top  ',
    );
    const b = normalizeReportTarget(
      'SITE_URL',
      'https://slot-example.com/promo?a=1&b=2&gclid=999',
    );
    expect(a).toBe('slot-example.com/promo?a=1&b=2');
    expect(b).toBe(a);
  });

  it('normalizes SOCIAL_ACCOUNT and BANK_OR_EWALLET_ACCOUNT targets deterministically', () => {
    expect(normalizeReportTarget('SOCIAL_ACCOUNT', '  @Bandar_Contoh  ')).toBe(
      'bandar_contoh',
    );
    expect(
      normalizeReportTarget('BANK_OR_EWALLET_ACCOUNT', '  BCA  1234-5678 90  '),
    ).toBe('bca 1234567890');
  });

  it('rejects raw HTML characters in target or text fields', () => {
    expect(() => assertNoRawHtml('<script>alert(1)</script>')).toThrow();
    expect(() => assertNoRawHtml('https://contoh.test/<b>promo</b>')).toThrow();
    expect(() => assertNoRawHtml('Situs promo di malam hari')).not.toThrow();
  });

  it('defangs URLs and domain names so targetDisplay and safeSummary never contain clickable links', () => {
    const display = defangTargetForDisplay(
      'SITE_URL',
      'https://slot-example.com/login?ref=abc',
    );
    expect(display).not.toMatch(/https?:\/\//i);
    expect(display).toContain('[.]');

    const summary = buildSafeSummary({
      category: 'SITE_URL',
      platform: 'Website',
      targetDisplay: display,
      observedAtIso: '2026-12-09T02:00:00.000Z',
      description: 'Muncul di iklan https://iklan-judi.net/banner',
    });
    expect(summary).not.toMatch(/https?:\/\//i);
    expect(summary).not.toContain('<');
    expect(summary).not.toContain('>');
    expect(summary).toContain('slot-example[.]com');
  });

  it('produces deterministic 64-hex HMAC target hashes and fails closed when REPORT_HMAC_KEY is missing', () => {
    const h1 = computeTargetHash('SITE_URL', 'slot-example.com/promo');
    const h2 = computeTargetHash('SITE_URL', 'slot-example.com/promo');
    const h3 = computeTargetHash('PROMO_CONTENT', 'slot-example.com/promo');
    expect(h1).toMatch(/^[a-f0-9]{64}$/);
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);

    delete process.env.REPORT_HMAC_KEY;
    expect(() => computeTargetHash('SITE_URL', 'slot-example.com/promo')).toThrow();
  });

  it('encrypts and decrypts report fields with AES-256-GCM bound to reportId and rejects tampering', () => {
    const reportId = '11111111-1111-4111-8111-111111111111';
    const otherId = '22222222-2222-4222-8222-222222222222';
    const cipher = encryptReportField('target', 'https://contoh.test/x', reportId);
    expect(cipher).not.toContain('contoh.test');
    expect(decryptReportField('target', cipher, reportId)).toBe(
      'https://contoh.test/x',
    );
    expect(() => decryptReportField('target', cipher, otherId)).toThrow();
  });

  it('generates high-entropy guest tracking tokens and verifies hashes in constant time', () => {
    const token = generateGuestTrackingToken();
    expect(token.length).toBeGreaterThanOrEqual(40);
    const hash = hashGuestTrackingToken(token);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(verifyGuestTrackingToken(token, hash)).toBe(true);
    expect(verifyGuestTrackingToken(`${token}x`, hash)).toBe(false);
  });

  it('routes BANK_OR_EWALLET_ACCOUNT to CekRekening and other categories to AduanKonten', () => {
    expect(resolveOfficialChannel('BANK_OR_EWALLET_ACCOUNT')).toMatchObject({
      code: 'CEK_REKENING',
      url: 'https://cekrekening.id/',
    });
    expect(resolveOfficialChannel('SITE_URL')).toMatchObject({
      code: 'ADUAN_KONTEN',
      url: 'https://aduankonten.id/',
    });
    expect(resolveOfficialChannel('SOCIAL_ACCOUNT').code).toBe('ADUAN_KONTEN');
    expect(resolveOfficialChannel('PROMO_CONTENT').code).toBe('ADUAN_KONTEN');
  });

  it('enforces the TDD 5.6 state machine transitions strictly', () => {
    expect(canTransitionReportStatus('SUBMITTED', 'UNDER_REVIEW')).toBe(true);
    expect(canTransitionReportStatus('SUBMITTED', 'NEEDS_INFO')).toBe(true);
    expect(canTransitionReportStatus('SUBMITTED', 'REJECTED')).toBe(true);
    expect(canTransitionReportStatus('SUBMITTED', 'FORWARDED')).toBe(false);
    expect(canTransitionReportStatus('UNDER_REVIEW', 'READY_TO_REPORT')).toBe(true);
    expect(canTransitionReportStatus('READY_TO_REPORT', 'FORWARDED')).toBe(true);
    expect(canTransitionReportStatus('FORWARDED', 'EXTERNAL_UPDATE')).toBe(true);
    expect(canTransitionReportStatus('REJECTED', 'UNDER_REVIEW')).toBe(false);
    expect(canTransitionReportStatus('EXTERNAL_UPDATE', 'READY_TO_REPORT')).toBe(
      false,
    );
  });
});
