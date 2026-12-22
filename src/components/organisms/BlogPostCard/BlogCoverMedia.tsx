import Image from 'next/image';

import { cn } from '@/lib/utils';

type BlogCoverMediaProps = {
  coverUrl: string | null;
  title: string;
  sizes: string;
  className?: string;
  imageClassName?: string;
  priority?: boolean;
};

export function BlogCoverMedia({
  coverUrl,
  title,
  sizes,
  className,
  imageClassName,
  priority = false,
}: BlogCoverMediaProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden bg-sop-primary-200',
        !coverUrl && 'sop-gradient-01',
        className,
      )}
    >
      {coverUrl ? (
        <Image
          src={coverUrl}
          alt={title}
          fill
          priority={priority}
          loading={priority ? undefined : 'lazy'}
          fetchPriority={priority ? 'high' : 'low'}
          decoding="async"
          className={cn('object-cover', imageClassName)}
          sizes={sizes}
          unoptimized
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center" aria-hidden="true">
          <span className="sop-headline-sm-bold text-sop-base-white/90">Sopet</span>
        </div>
      )}
    </div>
  );
}
