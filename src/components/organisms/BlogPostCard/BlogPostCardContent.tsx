import type { BlogPostListItemView } from '@/lib/blog/blogPostView';
import { cn } from '@/lib/utils';

type BlogPostCardContentProps = {
  item: BlogPostListItemView;
  titleClassName: string;
  excerptClassName?: string;
  className?: string;
};

/** Shared text stack for blog cards (server-safe). */
export function BlogPostCardContent({
  item,
  titleClassName,
  excerptClassName,
  className,
}: BlogPostCardContentProps) {
  const { post, publishedLabel } = item;

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {publishedLabel ? (
        <time
          className="inline-flex w-fit rounded-sop-100px bg-sop-neutral-gray-500 px-2.5 py-0.5 sop-body-2xs-medium text-sop-neutral-gray-300"
          dateTime={post.publishedAt ?? undefined}
        >
          {publishedLabel}
        </time>
      ) : null}
      <h2
        className={cn(
          'line-clamp-2 transition-colors group-hover:text-sop-primary-600',
          titleClassName,
        )}
      >
        {post.title}
      </h2>
      <p
        className={cn(
          'line-clamp-3 sop-body-sm-regular text-sop-neutral-gray-300',
          excerptClassName,
        )}
      >
        {post.excerpt}
      </p>
      <span className="mt-1 w-fit sop-body-sm-medium text-sop-primary-600 transition-colors group-hover:text-sop-primary-700 group-hover:underline">
        อ่านต่อ
      </span>
    </div>
  );
}
