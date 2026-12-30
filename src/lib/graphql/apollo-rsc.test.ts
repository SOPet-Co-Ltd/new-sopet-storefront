import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@apollo/client-integration-nextjs', () => ({
  ApolloClient: class {},
  InMemoryCache: class {},
  registerApolloClient: vi.fn(() => ({
    getClient: vi.fn(),
    query: vi.fn(),
    PreloadQuery: vi.fn(),
  })),
}));

import {
  createTimeoutSignal,
  DEFAULT_GRAPHQL_SSR_TIMEOUT_MS,
  getGraphqlSsrTimeoutMs,
} from '@/lib/graphql/apollo-rsc';

describe('getGraphqlSsrTimeoutMs', () => {
  it('returns the default 4000 ms when env var is unset or blank', () => {
    expect(DEFAULT_GRAPHQL_SSR_TIMEOUT_MS).toBe(4000);
    expect(getGraphqlSsrTimeoutMs({})).toBe(4000);
    expect(getGraphqlSsrTimeoutMs({ GRAPHQL_SSR_TIMEOUT_MS: '   ' })).toBe(4000);
  });

  it('uses a valid positive GRAPHQL_SSR_TIMEOUT_MS override', () => {
    expect(getGraphqlSsrTimeoutMs({ GRAPHQL_SSR_TIMEOUT_MS: '2500' })).toBe(2500);
    expect(getGraphqlSsrTimeoutMs({ GRAPHQL_SSR_TIMEOUT_MS: '1234.9' })).toBe(1234);
  });

  it('ignores invalid or non-positive GRAPHQL_SSR_TIMEOUT_MS values', () => {
    expect(getGraphqlSsrTimeoutMs({ GRAPHQL_SSR_TIMEOUT_MS: '0' })).toBe(4000);
    expect(getGraphqlSsrTimeoutMs({ GRAPHQL_SSR_TIMEOUT_MS: '-500' })).toBe(4000);
    expect(getGraphqlSsrTimeoutMs({ GRAPHQL_SSR_TIMEOUT_MS: 'abc' })).toBe(4000);
    expect(getGraphqlSsrTimeoutMs({ GRAPHQL_SSR_TIMEOUT_MS: 'NaN' })).toBe(4000);
  });
});

describe('createTimeoutSignal', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('aborts after timeoutMs elapses', async () => {
    const signal = createTimeoutSignal(40);

    expect(signal.aborted).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 75));
    expect(signal.aborted).toBe(true);
  });

  it('respects an upstream AbortSignal when aborted before timeout', () => {
    const controller = new AbortController();
    const signal = createTimeoutSignal(10_000, controller.signal);

    expect(signal.aborted).toBe(false);
    const reason = new Error('caller cancelled');
    controller.abort(reason);
    expect(signal.aborted).toBe(true);
    expect(signal.reason).toBe(reason);
  });
});
