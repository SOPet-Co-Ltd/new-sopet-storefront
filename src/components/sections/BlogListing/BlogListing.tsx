import dynamic from 'next/dynamic';
import type { AriaRole, ReactNode } from 'react';

import { BlogFeaturedPost } from '@/components/organisms/BlogPostCard/BlogFeaturedPost';
import { BlogPostCard } from '@/components/organisms/BlogPostCard/BlogPostCard';
import { BlogListingBreadcrumbs } from '@/components/sections/BlogListing/BlogListingBreadcrumbs';
import type { BlogPostCard as BlogPostCardData } from '@/lib/seo/fetch';
import { cn } from '@/lib/utils';

const BlogListingPagination = dynamic(
  () =>
    import('@/components/sections/BlogListing/BlogListingPagination').then(
      (mod) => mod.BlogListingPagination,
    ),
  { ssr: true },
);

const BLOG_INTRO =
  'คำแนะนำและข้อมูลเกี่ยวกับยาสัตว์ การดูแลสุขภาพสัตว์เลี้ยง และการเลือกซื้อสินค้าบน Sopet';

type BlogListingProps = {
  items: BlogPostCardData[];
  currentPage: number;
  totalPages: number;
  error?: boolean;
  className?: string;
};

function BlogListingMasthead() {
  return (
    <header className="rounded-sop-28 border border-sop-neutral-grayalpha-100 bg-sop-base-white/80 p-6 md:p-8">
      <BlogListingBreadcrumbs />
      <p className="mb-2 sop-body-sm-medium text-sop-primary-600">คลังความรู้ Sopet</p>
      <h1 className="sop-display-sm-bold text-sop-neutral-gray-200">บทความ</h1>
      <p className="mt-3 max-w-2xl sop-body-md-regular text-sop-neutral-gray-300">{BLOG_INTRO}</p>
    </header>
  );
}

function ListingPanel({
  children,
  className,
  role,
}: {
  children: ReactNode;
  className?: string;
  role?: AriaRole;
}) {
  return (
    <div
      className={cn(
        'rounded-sop-24 border border-sop-neutral-grayalpha-100 bg-sop-base-white px-6 py-10 md:px-10',
        className,
      )}
      role={role}
    >
      {children}
    </div>
  );
}

function BlogListingEmptyPanel() {
  return (
    <ListingPanel className="text-center">
      <p className="sop-body-md-medium text-sop-neutral-gray-300">ยังไม่มีบทความที่เผยแพร่</p>
      <p className="mt-2 sop-body-sm-regular text-sop-neutral-gray-400">
        กลับมาใหม่เร็วๆ นี้เพื่ออ่านคำแนะนำด้านสุขภาพสัตว์เลี้ยง
      </p>
    </ListingPanel>
  );
}

function BlogListingErrorPanel() {
  return (
    <ListingPanel className="text-center" role="status">
      <p className="sop-body-md-medium text-sop-neutral-gray-300">
        ไม่สามารถโหลดบทความได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง
      </p>
    </ListingPanel>
  );
}

export function BlogListing({
  items,
  currentPage,
  totalPages,
  error,
  className,
}: BlogListingProps) {
  const showFeatured = !error && currentPage === 1 && items.length > 0;
  const featuredPost = showFeatured ? items[0] : null;
  const gridPosts = showFeatured ? items.slice(1) : items;

  return (
    <main
      className={cn(
        'mx-auto min-h-[calc(100dvh-7.25rem)] w-full max-w-6xl px-4 py-8 md:py-10',
        className,
      )}
    >
      <div className="flex flex-col gap-8 md:gap-10">
        <BlogListingMasthead />

        {error ? <BlogListingErrorPanel /> : null}

        {!error && items.length === 0 ? <BlogListingEmptyPanel /> : null}

        {featuredPost ? (
          <div role="region" aria-label="บทความแนะนำ">
            <BlogFeaturedPost post={featuredPost} />
          </div>
        ) : null}

        {!error && gridPosts.length > 0 ? (
          <section aria-labelledby={showFeatured ? 'blog-more-heading' : undefined}>
            {showFeatured ? (
              <h2
                id="blog-more-heading"
                className="mb-5 sop-headline-sm-medium text-sop-neutral-gray-200"
              >
                บทความเพิ่มเติม
              </h2>
            ) : null}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {gridPosts.map((post) => (
                <BlogPostCard key={post.id} post={post} prefetch={false} />
              ))}
            </div>
          </section>
        ) : null}

        {!error && totalPages > 1 ? (
          <BlogListingPagination currentPage={currentPage} totalPages={totalPages} />
        ) : null}
      </div>
    </main>
  );
}
