import { afterEach, describe, expect, it, vi } from 'vitest';

import { isSiteNoindex } from './site-indexing';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('isSiteNoindex', () => {
  it('is off when SITE_NOINDEX is unset or empty (production default)', () => {
    vi.stubEnv('SITE_NOINDEX', '');
    expect(isSiteNoindex()).toBe(false);
  });

  it.each(['true', 'TRUE', ' true ', '1'])('is on for %j', (value) => {
    vi.stubEnv('SITE_NOINDEX', value);
    expect(isSiteNoindex()).toBe(true);
  });

  it.each(['false', '0', 'no', 'yes'])('stays off for %j', (value) => {
    vi.stubEnv('SITE_NOINDEX', value);
    expect(isSiteNoindex()).toBe(false);
  });
});
