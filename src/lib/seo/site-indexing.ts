import type { Metadata } from 'next';

/**
 * Site-wide search-indexing kill switch for non-production deployments (UAT).
 *
 * Set `SITE_NOINDEX=true` on the UAT Vercel project only. Production leaves it unset,
 * so a missing variable can never de-index the live store.
 *
 * Crawling stays allowed on purpose: a crawler must fetch a page to see `noindex`,
 * so blocking UAT in robots.txt would leave already-indexed URLs in search results.
 *
 * Server-only (next.config, route handlers, generateMetadata) — not a `NEXT_PUBLIC_*` value.
 */
export function isSiteNoindex(): boolean {
  const flag = process.env.SITE_NOINDEX?.trim().toLowerCase();
  return flag === 'true' || flag === '1';
}

/** `X-Robots-Tag` value sent on every response while the kill switch is on. */
export const SITE_NOINDEX_HEADER_VALUE = 'noindex, nofollow';

/** Page-level robots metadata while the kill switch is on. */
export const SITE_NOINDEX_ROBOTS: NonNullable<Metadata['robots']> = {
  index: false,
  follow: false,
};
