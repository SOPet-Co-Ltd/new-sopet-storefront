import type { NextConfig } from 'next';
import type { RemotePattern } from 'next/dist/shared/lib/image-config';
import { getBeamConnectSrcOrigins, getGraphqlWsConnectSrcOrigins } from './src/lib/config';
import { HTML_LIMITED_BOTS } from './src/lib/seo/html-limited-bots';
import { isSiteNoindex, SITE_NOINDEX_HEADER_VALUE } from './src/lib/seo/site-indexing';

function cdnRemotePattern(cdnUrl: string): RemotePattern | null {
  try {
    const parsed = new URL(cdnUrl);
    const protocol = parsed.protocol.replace(':', '');
    if (protocol !== 'http' && protocol !== 'https') {
      return null;
    }

    return {
      protocol,
      hostname: parsed.hostname,
      ...(parsed.port ? { port: parsed.port } : {}),
      pathname: '/**',
    };
  } catch {
    return null;
  }
}

function imageRemotePatterns(): RemotePattern[] {
  const isDev = process.env.NODE_ENV === 'development';
  const patterns: RemotePattern[] = [
    ...(isDev
      ? ([
          // Local MinIO accessed directly from browser (development only)
          {
            protocol: 'http',
            hostname: 'localhost',
            port: '9000',
            pathname: '/sopet-ecommerce-files/**',
          },
          // Local MinIO internal hostname (development only)
          {
            protocol: 'http',
            hostname: 'minio.sopet-backend.orb.local',
            port: '9000',
            pathname: '/sopet-ecommerce-files/**',
          },
        ] as RemotePattern[])
      : []),
    {
      protocol: 'https',
      hostname: 'images.unsplash.com',
    },
    // Cloudflare R2 — UAT public bucket + any pub-*.r2.dev
    {
      protocol: 'https',
      hostname: '**.r2.dev',
      pathname: '/**',
    },
    // Production custom domain for R2
    {
      protocol: 'https',
      hostname: 'cdn.sopet.org',
      pathname: '/**',
    },
  ];

  const cdnUrl = process.env.NEXT_PUBLIC_CDN_URL ?? process.env.CDN_URL;
  if (cdnUrl) {
    const pattern = cdnRemotePattern(cdnUrl);
    if (pattern) {
      patterns.push(pattern);
    }
  }

  return patterns;
}

/** Exported for unit tests — reads WS env at call time. */
export function buildProductionCsp(env: NodeJS.ProcessEnv = process.env): string {
  const wsOrigins = getGraphqlWsConnectSrcOrigins(env);
  const beamOrigins = getBeamConnectSrcOrigins(env);
  const connectSrc = [
    "'self'",
    ...beamOrigins,
    'https://www.google-analytics.com',
    'https://www.googletagmanager.com',
    'https://*.google-analytics.com',
    'https://*.analytics.google.com',
    'https://vercel.live',
    'https://*.vercel.live',
    ...wsOrigins,
  ].join(' ');

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https://fonts.gstatic.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    // Next.js + GTM/GA + Vercel Preview require script hosts; tighten further when CMP lands.
    "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://vercel.live",
    `connect-src ${connectSrc}`,
    "frame-src 'self' https://www.googletagmanager.com https://vercel.live",
    "form-action 'self'",
  ].join('; ');
}

const nextConfig: NextConfig = {
  htmlLimitedBots: HTML_LIMITED_BOTS,
  async headers() {
    // Read NODE_ENV at call time (module load may see Vite's "development").
    const skipCsp = process.env.NODE_ENV === 'development';
    return [
      {
        source: '/:path*',
        headers: [
          // Skip CSP locally so MinIO/http assets and HMR are unrestricted.
          ...(skipCsp ? [] : [{ key: 'Content-Security-Policy', value: buildProductionCsp() }]),
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          // UAT only (SITE_NOINDEX=true): covers every route, including robots/sitemap/llms.txt.
          ...(isSiteNoindex() ? [{ key: 'X-Robots-Tag', value: SITE_NOINDEX_HEADER_VALUE }] : []),
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=(self)',
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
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
      {
        source: '/user/wishlist',
        destination: '/user/favorites',
        permanent: true,
      },
      {
        source: '/user/reviews/written',
        destination: '/user/reviews?tab=written',
        permanent: true,
      },
    ];
  },
  images: {
    qualities: [75, 85],
    dangerouslyAllowLocalIP: process.env.NODE_ENV === 'development',
    remotePatterns: imageRemotePatterns(),
    dangerouslyAllowSVG: true,
    contentDispositionType: 'attachment',
    // Serve original CDN/R2 URLs. Vercel Image Optimization returns 402
    // OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED once the transform quota is hit.
    unoptimized: true,
  },
};

export default nextConfig;
