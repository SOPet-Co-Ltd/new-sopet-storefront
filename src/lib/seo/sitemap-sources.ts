import type { MetadataRoute } from 'next';

import { buildProductHref } from '@/lib/routing/productRoutes';
import { buildSellerHref } from '@/lib/routing/sellerRoutes';
import { POLICY_PATHS, REGULATORY_PATHS } from './constants';
import {
  fetchAllSitemapBlogPosts,
  fetchAllSitemapProducts,
  fetchApprovedCategories,
  fetchApprovedStores,
} from './fetch';
import { buildBlogPostHref } from '@/lib/routing/blogRoutes';
import { buildAbsoluteUrl } from './metadata';

/**
 * Collects all public sitemap URLs from static paths and GraphQL-backed sources.
 * When a GraphQL source fails, its URLs are omitted rather than failing the entire sitemap.
 *
 * Scale note: when URL count approaches ~45k, migrate to Next.js `generateSitemaps` index pattern.
 */
export async function collectSitemapUrls(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: buildAbsoluteUrl('/') },
    { url: buildAbsoluteUrl('/blog') },
  ];

  for (const policy of POLICY_PATHS) {
    entries.push({ url: buildAbsoluteUrl(`/policy/${policy.pathSegment}`) });
  }

  for (const page of REGULATORY_PATHS) {
    entries.push({ url: buildAbsoluteUrl(page.path) });
  }

  const [categories, products, stores, blogPosts] = await Promise.all([
    fetchApprovedCategories(),
    fetchAllSitemapProducts(),
    fetchApprovedStores(),
    fetchAllSitemapBlogPosts(),
  ]);

  if (categories) {
    for (const category of categories) {
      entries.push({ url: buildAbsoluteUrl(`/categories/${category.slug}`) });
    }
  }

  if (products) {
    for (const product of products) {
      entries.push({ url: buildAbsoluteUrl(buildProductHref(product, { encode: true })) });
    }
  }

  if (stores) {
    for (const store of stores) {
      entries.push({ url: buildAbsoluteUrl(buildSellerHref(store.slug)) });
    }
  }

  if (blogPosts) {
    for (const post of blogPosts) {
      entries.push({
        url: buildAbsoluteUrl(buildBlogPostHref(post.slug)),
        lastModified: new Date(post.updatedAt),
      });
    }
  }

  return entries;
}
