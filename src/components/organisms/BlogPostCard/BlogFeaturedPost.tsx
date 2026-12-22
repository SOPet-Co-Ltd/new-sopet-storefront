import Link from 'next/link';

import { BlogCoverMedia } from '@/components/organisms/BlogPostCard/BlogCoverMedia';
import { BlogPostCardContent } from '@/components/organisms/BlogPostCard/BlogPostCardContent';
import { buildBlogPostListItemView } from '@/lib/blog/blogPostView';
import type { BlogPostCard as BlogPostCardData } from '@/lib/seo/fetch';
import { cn } from '@/lib/utils';

type BlogFeaturedPostProps = {
  post: BlogPostCardData;
  className?: string;
};

export function BlogFeaturedPost({ post, className }: BlogFeaturedPostProps) {
  const item = buildBlogPostListItemView(post);

  return (
    <div className={cn('w-full', className)}>
      <p className="mb-4 sop-body-sm-medium text-sop-primary-600">บทความล่าสุด</p>
      <article className="overflow-hidden rounded-sop-28 border border-sop-neutral-grayalpha-100 bg-sop-base-white shadow-sm transition-shadow hover:shadow-md motion-reduce:transition-none">
        <Link
          href={item.href}
          prefetch
          className="group flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sop-primary-500 focus-visible:ring-offset-2 lg:flex-row"
        >
          <div className="relative block aspect-[16/10] w-full shrink-0 overflow-hidden lg:aspect-auto lg:min-h-[320px] lg:w-[58%]">
            <BlogCoverMedia
              coverUrl={item.coverUrl}
              title={post.title}
              sizes="(max-width: 1024px) 100vw, 58vw"
              className="absolute inset-0"
              imageClassName="transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
              priority
            />
          </div>
          <BlogPostCardContent
            item={item}
            titleClassName="sop-headline-md-medium text-sop-neutral-gray-200"
            className="flex-1 p-5 md:gap-3 md:p-6 lg:justify-center lg:p-8"
          />
        </Link>
      </article>
    </div>
  );
}
