import { UnprocessableEntityException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  assertDeliverableRequirements,
  assertFundingPublishInvariant,
  buildPrivateObjectKey,
  parseRewardIdr,
  sanitizeKaryaText,
  sanitizePlainText,
  sanitizeUploadFileName,
  validatePaymentProofObjectKey,
  validateSubmissionFiles,
  validateUploadRequest,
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

  it('sanitizes plain submission/dispute text without blocking scam-report keywords, while rejecting HTML and null bytes', () => {
    const disputeText =
      'Mitra meminta pekerja wajib deposit dulu sebelum pembayaran dikirim.';
    expect(sanitizePlainText(disputeText, 10, 2000)).toBe(disputeText);

    expect(() => sanitizePlainText('<b>bad</b> text', 5, 100)).toThrow(
      UnprocessableEntityException,
    );
    expect(() => sanitizePlainText('teks\u0000rusak', 5, 100)).toThrow(
      UnprocessableEntityException,
    );
    expect(() => sanitizePlainText('   pendek   ', 10, 100)).toThrow(
      UnprocessableEntityException,
    );
  });

  it('validates private submission object keys, MIME allowlist, duplicate keys, and file size cap', () => {
    const assignmentId = '45000000-4500-4000-8000-000000000001';
    const valid = validateSubmissionFiles(assignmentId, [
      {
        objectKey: `karya/assignments/${assignmentId}/submissions/hasil-v1.pdf`,
        mime: 'application/pdf',
        sizeBytes: 102400,
      },
    ]);
    expect(valid).toHaveLength(1);
    expect(valid[0]?.sizeBytes).toBe(102400n);

    // Reject public URL, traversal, foreign assignment key, disallowed MIME, oversized file, duplicate key
    const invalidCases = [
      [{ objectKey: 'https://evil.example/file.pdf', mime: 'application/pdf', sizeBytes: 100 }],
      [{ objectKey: `karya/assignments/${assignmentId}/submissions/../secret.pdf`, mime: 'application/pdf', sizeBytes: 100 }],
      [{ objectKey: 'karya/assignments/99999999-9999-4000-8000-000000000009/submissions/a.pdf', mime: 'application/pdf', sizeBytes: 100 }],
      [{ objectKey: `karya/assignments/${assignmentId}/submissions/payload.exe`, mime: 'application/x-msdownload', sizeBytes: 100 }],
      [{ objectKey: `karya/assignments/${assignmentId}/submissions/invalid.pdf`, mime: '__proto__', sizeBytes: 100 }],
      [{ objectKey: `karya/assignments/${assignmentId}/submissions/huge.pdf`, mime: 'application/pdf', sizeBytes: 10_485_761 }],
      [{ objectKey: `karya/assignments/${assignmentId}/submissions/spoofed.zip`, mime: 'image/png', sizeBytes: 100 }],
      [
        { objectKey: `karya/assignments/${assignmentId}/submissions/dup.pdf`, mime: 'application/pdf', sizeBytes: 100 },
        { objectKey: `karya/assignments/${assignmentId}/submissions/dup.pdf`, mime: 'application/pdf', sizeBytes: 100 },
      ],
    ];
    for (const files of invalidCases) {
      expect(() => validateSubmissionFiles(assignmentId, files)).toThrow(
        UnprocessableEntityException,
      );
    }
  });

  it('enforces deliverableTypeSnapshot requirements for TEXT, FILE, and TEXT_AND_FILE', () => {
    const pdf = [{ mime: 'application/pdf' }];
    expect(() => assertDeliverableRequirements('TEXT', 'Hasil teks', [])).not.toThrow();
    expect(() => assertDeliverableRequirements('TEXT', null, [])).toThrow(UnprocessableEntityException);
    expect(() => assertDeliverableRequirements('TEXT', 'Hasil teks', pdf)).toThrow(UnprocessableEntityException);

    expect(() => assertDeliverableRequirements('FILE', null, pdf)).not.toThrow();
    expect(() => assertDeliverableRequirements('FILE', 'Catatan opsional', pdf)).not.toThrow();
    expect(() => assertDeliverableRequirements('FILE', 'Tanpa file', [])).toThrow(UnprocessableEntityException);

    expect(() => assertDeliverableRequirements('TEXT_AND_FILE', 'Hasil teks', pdf)).not.toThrow();
    expect(() => assertDeliverableRequirements('TEXT_AND_FILE', 'Tanpa file', [])).toThrow(UnprocessableEntityException);
    expect(() => assertDeliverableRequirements('TEXT_AND_FILE', null, pdf)).toThrow(UnprocessableEntityException);
  });

  it('sanitizes upload filenames, blocks dangerous extensions/traversal, and builds valid private object keys (WBS 4.4)', () => {
    const assignmentId = '45000000-4500-4000-8000-000000000001';
    const uuid = '11111111-2222-4333-8444-555555555555';

    expect(sanitizeUploadFileName('Bukti Transfer #1.PDF', 'application/pdf')).toBe(
      'bukti-transfer-1.pdf',
    );
    expect(() =>
      sanitizeUploadFileName('bukti.zip', 'image/png'),
    ).toThrow(UnprocessableEntityException);
    expect(() =>
      sanitizeUploadFileName('dokumen.docx', 'application/pdf'),
    ).toThrow(UnprocessableEntityException);
    for (const badName of [
      '',
      '../secret.pdf',
      'dir/file.pdf',
      'dir\\file.pdf',
      'xss.svg',
      'page.html',
      'script.js',
      'malware.exe',
      'noext',
    ]) {
      expect(() => sanitizeUploadFileName(badName)).toThrow(
        UnprocessableEntityException,
      );
    }

    const subKey = buildPrivateObjectKey(
      'KARYA_SUBMISSION',
      assignmentId,
      'hasil-v1.pdf',
      uuid,
    );
    expect(subKey).toBe(
      `karya/assignments/${assignmentId}/submissions/${uuid}-hasil-v1.pdf`,
    );
    expect(
      validateSubmissionFiles(assignmentId, [
        { objectKey: subKey, mime: 'application/pdf', sizeBytes: 1024 },
      ]),
    ).toHaveLength(1);

    const proofKey = buildPrivateObjectKey(
      'KARYA_PAYMENT_PROOF',
      assignmentId,
      'bukti.png',
      uuid,
    );
    expect(proofKey).toBe(
      `karya/assignments/${assignmentId}/payment-proof/${uuid}-bukti.png`,
    );
    expect(validatePaymentProofObjectKey(assignmentId, proofKey)).toBe(proofKey);

    for (const badProofKey of [
      'https://evil.example/bukti.png',
      `karya/assignments/${assignmentId}/submissions/${uuid}-bukti.png`,
      `karya/assignments/${assignmentId}/payment-proof/../secret.png`,
      `karya/assignments/${assignmentId}/payment-proof/${uuid}-bukti.txt`,
      `karya/assignments/${assignmentId}/payment-proof/${uuid}-bukti.webp`,
      `karya/assignments/${assignmentId}/payment-proof/${uuid}-bukti.zip`,
      'karya/assignments/99999999-9999-4000-8000-000000000009/payment-proof/a.png',
    ]) {
      expect(() =>
        validatePaymentProofObjectKey(assignmentId, badProofKey),
      ).toThrow(UnprocessableEntityException);
    }
  });

  it('enforces TDD 8 MIME allowlist (PDF, JPEG, PNG, TXT, CSV for submission; PDF, JPEG, PNG for proof) and size caps', () => {
    expect(
      validateUploadRequest('KARYA_SUBMISSION', 'application/pdf', 10_485_760),
    ).toEqual({ mime: 'application/pdf', maxBytes: 10_485_760 });
    expect(() =>
      validateUploadRequest('KARYA_SUBMISSION', 'application/pdf', 10_485_761),
    ).toThrow(UnprocessableEntityException);
    for (const disallowed of [
      'image/svg+xml',
      'image/webp',
      'application/zip',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ]) {
      expect(() =>
        validateUploadRequest('KARYA_SUBMISSION', disallowed, 1024),
      ).toThrow(UnprocessableEntityException);
    }

    expect(
      validateUploadRequest('KARYA_PAYMENT_PROOF', 'image/png', 5_242_880),
    ).toEqual({ mime: 'image/png', maxBytes: 5_242_880 });
    expect(() =>
      validateUploadRequest('KARYA_PAYMENT_PROOF', 'image/png', 5_242_881),
    ).toThrow(UnprocessableEntityException);
    for (const disallowed of ['application/zip', 'image/webp', 'text/plain']) {
      expect(() =>
        validateUploadRequest('KARYA_PAYMENT_PROOF', disallowed, 1024),
      ).toThrow(UnprocessableEntityException);
    }
  });
});
