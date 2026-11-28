import { shouldServeApiDocs } from './api-docs.js';

describe('shouldServeApiDocs', () => {
  it('serves docs outside production', () => {
    expect(shouldServeApiDocs('development')).toBe(true);
    expect(shouldServeApiDocs(undefined)).toBe(true);
  });

  it('never serves docs in production', () => {
    expect(shouldServeApiDocs('production')).toBe(false);
  });
});
