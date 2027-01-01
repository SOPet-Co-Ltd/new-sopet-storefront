import { HttpLink } from '@apollo/client';
import {
  ApolloClient,
  InMemoryCache,
  registerApolloClient,
} from '@apollo/client-integration-nextjs';
import { headers as nextHeaders } from 'next/headers';
import { buildBffSignatureHeaders } from '@/lib/auth/bff-signature';
import { buildGraphqlSsrBypassHeaders, GRAPHQL_URL } from '@/lib/config';
import { typePolicies } from '@/lib/graphql/cachePolicies';
import { fragmentRegistry } from '@/lib/graphql/fragmentRegistry';

const CLIENT_IP_HEADER = 'x-sopet-client-ip';
const VERCEL_FORWARDED_FOR_HEADER = 'x-vercel-forwarded-for';
const FORWARDED_FOR_HEADER = 'x-forwarded-for';
const REAL_IP_HEADER = 'x-real-ip';
const REQUEST_ID_HEADER = 'x-request-id';

export const DEFAULT_GRAPHQL_SSR_TIMEOUT_MS = 4000;
export const DEFAULT_PUBLIC_REVALIDATE_SECONDS = 60;

/**
 * Returns the SSR GraphQL fetch timeout in ms. Defaults to 4000 ms so a hung
 * backend or Cloudflare 522 degrades cleanly via runSsrPreloadQueries instead
 * of hanging SSR responses. Override with GRAPHQL_SSR_TIMEOUT_MS.
 */
export function getGraphqlSsrTimeoutMs(env: NodeJS.ProcessEnv = process.env): number {
  const raw = env.GRAPHQL_SSR_TIMEOUT_MS?.trim();
  if (!raw) {
    return DEFAULT_GRAPHQL_SSR_TIMEOUT_MS;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_GRAPHQL_SSR_TIMEOUT_MS;
  }
  return Math.floor(parsed);
}

/**
 * Builds an AbortSignal that aborts after timeoutMs, composed with an optional
 * upstream signal so caller cancellations are still respected.
 */
export function createTimeoutSignal(
  timeoutMs: number,
  upstreamSignal?: AbortSignal | null,
): AbortSignal {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  if (!upstreamSignal) {
    return timeoutSignal;
  }
  return AbortSignal.any([upstreamSignal, timeoutSignal]);
}

function firstHop(value: string | null): string | null {
  const hop = value?.split(',')[0]?.trim() ?? '';
  return hop || null;
}

function buildRscUpstreamHeaders(headerStore: Headers): Record<string, string> {
  const out: Record<string, string> = {};

  const requestId = headerStore.get(REQUEST_ID_HEADER)?.trim();
  out[REQUEST_ID_HEADER] = requestId || crypto.randomUUID();

  const clientIp =
    firstHop(headerStore.get(VERCEL_FORWARDED_FOR_HEADER)) ||
    firstHop(headerStore.get(REAL_IP_HEADER)) ||
    firstHop(headerStore.get(FORWARDED_FOR_HEADER));
  if (clientIp) {
    out[CLIENT_IP_HEADER] = clientIp;
    out[FORWARDED_FOR_HEADER] = clientIp;
  }

  return out;
}

function resolveRequestUrl(uri: RequestInfo | URL): string {
  if (typeof uri === 'string') return uri;
  if (uri instanceof URL) return uri.toString();
  return uri.url;
}

/**
 * ISR-safe fetch wrapper for public catalog/SEO RSC queries.
 * Intentionally does NOT call `next/headers()` so Next.js can statically cache
 * and revalidate responses instead of forcing dynamic SSR on every request.
 */
export function createPublicRscFetch(
  revalidateSeconds: number = DEFAULT_PUBLIC_REVALIDATE_SECONDS,
): typeof fetch {
  return async (uri, options) => {
    const signal = createTimeoutSignal(getGraphqlSsrTimeoutMs(), options?.signal);
    const headers = new Headers(options?.headers);
    const sigHeaders = buildBffSignatureHeaders(options?.method ?? 'POST', resolveRequestUrl(uri));
    for (const [key, value] of Object.entries(sigHeaders)) {
      headers.set(key, value);
    }
    const existingNext = (options as (RequestInit & { next?: Record<string, unknown> }) | undefined)
      ?.next;
    return fetch(uri, {
      ...options,
      headers,
      signal,
      ...(existingNext ? {} : { next: { revalidate: revalidateSeconds } }),
    } as RequestInit);
  };
}

function makePublicRscApolloClient(): ApolloClient {
  return new ApolloClient({
    cache: new InMemoryCache({ typePolicies, fragments: fragmentRegistry }),
    link: new HttpLink({
      uri: GRAPHQL_URL,
      headers: buildGraphqlSsrBypassHeaders(),
      fetch: createPublicRscFetch(),
    }),
  });
}

function makeRscApolloClient(): ApolloClient {
  return new ApolloClient({
    cache: new InMemoryCache({ typePolicies, fragments: fragmentRegistry }),
    link: new HttpLink({
      uri: GRAPHQL_URL,
      credentials: 'include',
      headers: buildGraphqlSsrBypassHeaders(),
      fetch: async (uri, options) => {
        let extra: Record<string, string> = {};
        try {
          extra = buildRscUpstreamHeaders(await nextHeaders());
        } catch {
          extra = {};
        }
        const headers = new Headers(options?.headers);
        const sigHeaders = buildBffSignatureHeaders(
          options?.method ?? 'POST',
          resolveRequestUrl(uri),
        );
        for (const [key, value] of Object.entries({ ...extra, ...sigHeaders })) {
          headers.set(key, value);
        }
        const signal = createTimeoutSignal(getGraphqlSsrTimeoutMs(), options?.signal);
        return fetch(uri, { ...options, headers, signal });
      },
    }),
  });
}

export const { getClient, query, PreloadQuery } = registerApolloClient(makeRscApolloClient);
export const { getClient: getPublicClient } = registerApolloClient(makePublicRscApolloClient);
