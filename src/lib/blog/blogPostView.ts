import { formatBlogPublishedDate } from '@/lib/blog/formatPublishedDate';
import { buildBlogPostHref } from '@/lib/routing/blogRoutes';
import type { BlogPostCard as BlogPostCardData } from '@/lib/seo/fetch';
import { resolveAbsoluteImageUrl } from '@/lib/seo/metadata';

export type BlogPostListItemView = {
  post: BlogPostCardData;
  href: string;
  coverUrl: string | null;
  publishedLabel: string | null;
};

export function buildBlogPostListItemView(post: BlogPostCardData): BlogPostListItemView {
  return {
    post,
    href: buildBlogPostHref(post.slug),
    coverUrl: resolveAbsoluteImageUrl(post.coverImageUrl) ?? null,
    publishedLabel: formatBlogPublishedDate(post.publishedAt),
  };
}
