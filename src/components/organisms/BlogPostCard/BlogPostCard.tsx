import Image from 'next/image';
import Link from 'next/link';

import type { BlogPostCard as BlogPostCardData } from '@/lib/seo/fetch';
import { buildBlogPostHref } from '@/lib/routing/blogRoutes';
import { resolveAbsoluteImageUrl } from '@/lib/seo/metadata';

type BlogPostCardProps = {
  post: BlogPostCardData;
};

function formatPublishedDate(value: string | null | undefined): string | null {
  if (!value) return null;
  return new Date(value).toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function BlogPostCard({ post }: BlogPostCardProps) {
  const href = buildBlogPostHref(post.slug);
  const coverUrl = resolveAbsoluteImageUrl(post.coverImageUrl);
  const publishedLabel = formatPublishedDate(post.publishedAt);

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-sop-primary-300 bg-white shadow-sm">
      <Link href={href} className="relative block aspect-[16/9] w-full bg-sop-primary-100">
        {coverUrl ? (
          <Image
            src={coverUrl}
            alt=""
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 33vw"
            unoptimized
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-sop-neutral-500">
            Sopet
          </div>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        {publishedLabel ? (
          <time className="text-xs text-sop-neutral-500" dateTime={post.publishedAt ?? undefined}>
            {publishedLabel}
          </time>
        ) : null}
        <h2 className="text-lg font-semibold text-sop-neutral-900">
          <Link href={href} className="hover:text-sop-primary-700">
            {post.title}
          </Link>
        </h2>
        <p className="line-clamp-3 text-sm text-sop-neutral-700">{post.excerpt}</p>
        <Link
          href={href}
          className="mt-auto text-sm font-medium text-sop-primary-700 hover:underline"
        >
          อ่านต่อ
        </Link>
      </div>
    </article>
  );
}
