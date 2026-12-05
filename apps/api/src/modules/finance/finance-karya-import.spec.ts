import { buildDefaultKaryaImportNote } from './finance-rules.js';

describe('buildDefaultKaryaImportNote', () => {
  it('formats a clean job title into an Indonesian import note', () => {
    expect(buildDefaultKaryaImportNote('Entri Data Katalog UMKM')).toBe(
      'Impor Karya: Entri Data Katalog UMKM',
    );
  });

  it('strips raw angle brackets and invisible characters safely', () => {
    expect(
      buildDefaultKaryaImportNote('  <script>Tugas\u200B Ringkas</script>  '),
    ).toBe('Impor Karya: scriptTugas Ringkas/script');
  });

  it('truncates long titles to stay within the 500 character limit', () => {
    const result = buildDefaultKaryaImportNote('A'.repeat(600));
    expect(result.length).toBeLessThanOrEqual(500);
    expect(result.startsWith('Impor Karya: ')).toBe(true);
  });

  it('falls back to a generic note when the title has no usable characters', () => {
    expect(buildDefaultKaryaImportNote('   <> \u200B  ')).toBe(
      'Impor pendapatan Karya',
    );
  });
});
