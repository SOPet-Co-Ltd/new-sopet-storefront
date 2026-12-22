import Link from 'next/link';

import { BlogCoverMedia } from '@/components/organisms/BlogPostCard/BlogCoverMedia';
import { BlogPostCardContent } from '@/components/organisms/BlogPostCard/BlogPostCardContent';
import { buildBlogPostListItemView } from '@/lib/blog/blogPostView';
import type { BlogPostCard as BlogPostCardData } from '@/lib/seo/fetch';
import { cn } from '@/lib/utils';

type BlogPostCardProps = {
  post: BlogPostCardData;
  className?: string;
  /** Disable Next.js link prefetch for below-the-fold grid items. */
  prefetch?: boolean;
};

export function BlogPostCard({ post, className, prefetch = false }: BlogPostCardProps) {
  const item = buildBlogPostListItemView(post);

  return (
    <article
      className={cn(
        'overflow-hidden rounded-sop-24 border border-sop-neutral-grayalpha-100 bg-sop-base-white shadow-sm transition-shadow hover:shadow-md motion-reduce:transition-none',
        className,
      )}
    >
      <Link
        href={item.href}
        prefetch={prefetch}
        className="group flex h-full flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sop-primary-500 focus-visible:ring-offset-2"
      >
        <div className="relative block aspect-[4/3] w-full overflow-hidden">
          <BlogCoverMedia
            coverUrl={item.coverUrl}
            title={post.title}
            sizes="(max-width: 768px) 100vw, 33vw"
            className="absolute inset-0"
            imageClassName="transition-transform duration-300 ease-out group-hover:scale-[1.04] motion-reduce:group-hover:scale-100"
          />
        </div>
        <BlogPostCardContent
          item={item}
          titleClassName="sop-headline-sm-medium text-sop-neutral-gray-200"
          className="flex-1 p-5"
        />
      </Link>
    </article>
  );
}
