import { decodeRouteParam, encodeRouteParam } from '@/lib/routing/categoryRoutes';

export function buildBlogPostHref(slug: string): string {
  return `/blog/${encodeRouteParam(decodeRouteParam(slug))}`;
}

export function decodeBlogSlugParam(value: string): string {
  return decodeRouteParam(value);
}
