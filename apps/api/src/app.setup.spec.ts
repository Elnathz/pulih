import { parseCorsOrigins } from './app.setup.js';

describe('parseCorsOrigins', () => {
  it('returns an empty list when unset, so no origin is allowed', () => {
    expect(parseCorsOrigins(undefined)).toEqual([]);
    expect(parseCorsOrigins('')).toEqual([]);
  });

  it('splits a comma separated list and trims whitespace', () => {
    expect(
      parseCorsOrigins('http://localhost:3000, https://pulih.example ,'),
    ).toEqual(['http://localhost:3000', 'https://pulih.example']);
  });
});
