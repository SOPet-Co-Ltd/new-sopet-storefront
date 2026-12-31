import { describe, expect, it, vi } from 'vitest';
import { HTML_LIMITED_BOT_UA_RE } from 'next/dist/shared/lib/router/utils/html-bots';
import { getBeamConnectSrcOrigins } from './src/lib/config';
import nextConfig, { buildProductionCsp } from './next.config';

describe('next.config redirects', () => {
  it('redirects /products to /search and /categories to home', async () => {
    const redirects = await nextConfig.redirects?.();

    expect(redirects).toEqual(
      expect.arrayContaining([
        {
          source: '/products',
          destination: '/search',
          permanent: true,
        },
        {
          source: '/categories',
          destination: '/',
          permanent: true,
        },
      ]),
    );
  });
});

describe('next.config htmlLimitedBots', () => {
  const GOOGLEBOT_MOBILE =
    'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

  it('sends metadata in <head> to Googlebot, which the Next.js default list leaves out', () => {
    expect(nextConfig.htmlLimitedBots?.test(GOOGLEBOT_MOBILE)).toBe(true);
    // When this fails, Next.js covers Googlebot itself and the override can be removed.
    expect(HTML_LIMITED_BOT_UA_RE.test(GOOGLEBOT_MOBILE)).toBe(false);
  });

  it('keeps the whole Next.js default list', () => {
    expect(nextConfig.htmlLimitedBots?.source).toContain(HTML_LIMITED_BOT_UA_RE.source);
  });

  it.each([
    'Google-InspectionTool/1.0',
    'bingbot/2.0',
    'facebookexternalhit/1.1',
    'Twitterbot/1.0',
  ])('keeps the Next.js default crawler %s', (userAgent) => {
    expect(nextConfig.htmlLimitedBots?.test(userAgent)).toBe(true);
  });

  it.each([
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari Line/14.20.0',
  ])('keeps streaming for shoppers: %s', (userAgent) => {
    expect(nextConfig.htmlLimitedBots?.test(userAgent)).toBe(false);
  });
});

describe('next.config security headers', () => {
  it('sets CSP, HSTS, and frame protection on all routes', async () => {
    const headers = await nextConfig.headers?.();
    const globalHeaders = headers?.find((entry) => entry.source === '/:path*')?.headers ?? [];
    const byKey = Object.fromEntries(globalHeaders.map((h) => [h.key, h.value]));

    // Vitest runs with NODE_ENV=test, so production CSP is applied.
    // Beam origin follows process.env (CI may set playground NEXT_PUBLIC_BEAM_API_BASE_URL).
    const [beamOrigin] = getBeamConnectSrcOrigins();
    expect(byKey['Content-Security-Policy']).toContain("frame-ancestors 'none'");
    expect(byKey['Content-Security-Policy']).toContain(beamOrigin);
    expect(byKey['Content-Security-Policy']).not.toContain('omise');
    expect(byKey['Content-Security-Policy']).toContain("img-src 'self' data: blob: https:");
    expect(byKey['Content-Security-Policy']).not.toContain("'wasm-unsafe-eval'");
    expect(byKey['Content-Security-Policy']).not.toContain("'unsafe-eval'");
    expect(byKey['Strict-Transport-Security']).toContain('max-age=63072000');
    expect(byKey['X-Frame-Options']).toBe('DENY');
    expect(byKey['X-Content-Type-Options']).toBe('nosniff');
    expect(byKey['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
  });

  it('omits X-Robots-Tag when SITE_NOINDEX is unset (production)', async () => {
    vi.stubEnv('SITE_NOINDEX', '');
    const headers = await nextConfig.headers?.();
    const globalHeaders = headers?.find((entry) => entry.source === '/:path*')?.headers ?? [];

    expect(globalHeaders.some((h) => h.key === 'X-Robots-Tag')).toBe(false);
    vi.unstubAllEnvs();
  });

  it('sends X-Robots-Tag noindex on all routes when SITE_NOINDEX=true (UAT)', async () => {
    vi.stubEnv('SITE_NOINDEX', 'true');
    const headers = await nextConfig.headers?.();
    const globalHeaders = headers?.find((entry) => entry.source === '/:path*')?.headers ?? [];
    const byKey = Object.fromEntries(globalHeaders.map((h) => [h.key, h.value]));

    expect(byKey['X-Robots-Tag']).toBe('noindex, nofollow');
    vi.unstubAllEnvs();
  });

  it('allows GraphQL API WebSocket origin in connect-src when backend origin is set', () => {
    const csp = buildProductionCsp({
      NODE_ENV: 'test',
      NEXT_PUBLIC_GRAPHQL_BACKEND_ORIGIN: 'https://api.example.com',
    });

    expect(csp).toContain('wss://api.example.com');
    expect(csp).toContain('https://api.beamcheckout.com');
  });

  it('allows explicit NEXT_PUBLIC_GRAPHQL_WS_URL origin in connect-src', () => {
    const csp = buildProductionCsp({
      NODE_ENV: 'test',
      NEXT_PUBLIC_GRAPHQL_WS_URL: 'wss://payments-api.sopet.org/graphql',
    });

    expect(csp).toContain('wss://payments-api.sopet.org');
  });

  it('allows Beam playground API origin in connect-src when NEXT_PUBLIC_BEAM_API_BASE_URL is set', () => {
    const csp = buildProductionCsp({
      NODE_ENV: 'test',
      NEXT_PUBLIC_BEAM_API_BASE_URL: 'https://playground.api.beamcheckout.com',
    });

    expect(csp).toContain('https://playground.api.beamcheckout.com');
  });

  it('defaults Beam connect-src to production API when NEXT_PUBLIC_BEAM_API_BASE_URL is unset', () => {
    const csp = buildProductionCsp({ NODE_ENV: 'test' });

    expect(csp).toContain('https://api.beamcheckout.com');
    expect(csp).not.toContain('https://playground.api.beamcheckout.com');
  });
});

describe('next.config images', () => {
  it('skips Vercel Image Optimization so product and cart images load from the CDN', () => {
    expect(nextConfig.images?.unoptimized).toBe(true);
  });

  it('disables dangerouslyAllowLocalIP and omits local MinIO patterns outside development', () => {
    expect(nextConfig.images?.dangerouslyAllowLocalIP).toBe(false);
    expect(nextConfig.images?.remotePatterns).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          hostname: 'minio.sopet-backend.orb.local',
        }),
      ]),
    );
    expect(nextConfig.images?.remotePatterns).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          hostname: 'localhost',
        }),
      ]),
    );
  });

  it('allows Cloudflare R2 public buckets and production CDN', () => {
    expect(nextConfig.images?.remotePatterns).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          protocol: 'https',
          hostname: '**.r2.dev',
          pathname: '/**',
        }),
        expect.objectContaining({
          protocol: 'https',
          hostname: 'cdn.sopet.org',
          pathname: '/**',
        }),
      ]),
    );
  });
});
