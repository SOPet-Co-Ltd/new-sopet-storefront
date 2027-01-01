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
  createPublicRscFetch,
  createTimeoutSignal,
  DEFAULT_GRAPHQL_SSR_TIMEOUT_MS,
  DEFAULT_PUBLIC_REVALIDATE_SECONDS,
  getGraphqlSsrTimeoutMs,
} from '@/lib/graphql/apollo-rsc';

const mockHeaders = vi.fn(() => {
  throw new Error('next/headers must not be called by public ISR fetch');
});

vi.mock('next/headers', () => ({
  headers: () => mockHeaders(),
}));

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

describe('createPublicRscFetch', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    mockHeaders.mockClear();
  });

  it('does not call next/headers and applies revalidate + timeout signal', async () => {
    const fetchMock = vi.fn(async () => new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const publicFetch = createPublicRscFetch();
    await publicFetch('https://api.example.com/graphql', { method: 'POST' });

    expect(mockHeaders).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit & { next?: unknown }];
    expect(init.next).toEqual({ revalidate: DEFAULT_PUBLIC_REVALIDATE_SECONDS });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('attaches HMAC signature headers per request when BFF_SIGNING_SECRET is set', async () => {
    vi.stubEnv('BFF_SIGNING_SECRET', 'rsc-hmac-secret');
    const fetchMock = vi.fn(async () => new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const publicFetch = createPublicRscFetch();
    await publicFetch('https://api.example.com/graphql', { method: 'POST' });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Headers;
    expect(headers.get('x-sopet-ts')).toMatch(/^\d+$/);
    expect(headers.get('x-sopet-nonce')).toBeTruthy();
    expect(headers.get('x-sopet-sig')).toMatch(/^[0-9a-f]{64}$/);
    vi.unstubAllEnvs();
  });
});
