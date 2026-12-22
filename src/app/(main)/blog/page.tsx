import type { Metadata } from 'next';

import { BlogPostCard } from '@/components/organisms/BlogPostCard/BlogPostCard';
import { BlogListingPagination } from '@/components/sections/BlogListing/BlogListingPagination';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { parseListingPageParam } from '@/lib/search/parseListingPageParam';
import { fetchBlogPosts } from '@/lib/seo/fetch';
import { getBlogIndexIndexation } from '@/lib/seo/indexability';
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from '@/lib/seo/json-ld';
import { buildAbsoluteUrl, buildBlogIndexMetadata } from '@/lib/seo/metadata';

export const revalidate = 60;

type Props = {
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { page } = await searchParams;
  return buildBlogIndexMetadata(page);
}

export default async function BlogIndexPage({ searchParams }: Props) {
  const { page: pageParam } = await searchParams;
  const currentPage = parseListingPageParam(pageParam);
  const indexation = getBlogIndexIndexation(pageParam);
  const connection = await fetchBlogPosts(currentPage, 12);

  if (!connection) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-10">
        <h1 className="text-2xl font-semibold text-sop-neutral-900">บทความ</h1>
        <p className="mt-4 text-sop-neutral-700" role="status">
          ไม่สามารถโหลดบทความได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง
        </p>
      </main>
    );
  }

  const { items, pagination } = connection;
  const jsonLd = indexation.indexable
    ? [
        buildCollectionPageJsonLd({
          name: 'บทความ Sopet',
          description: 'บทความเกี่ยวกับยาสัตว์และการดูแลสัตว์เลี้ยง',
          url: buildAbsoluteUrl('/blog'),
        }),
        buildBreadcrumbJsonLd([
          { name: 'หน้าแรก', url: buildAbsoluteUrl('/') },
          { name: 'บทความ', url: buildAbsoluteUrl('/blog') },
        ]),
      ]
    : [];

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10">
      {jsonLd.length > 0 ? <JsonLdScript data={jsonLd} /> : null}
      <h1 className="text-2xl font-semibold text-sop-neutral-900">บทความ</h1>
      <p className="mt-2 max-w-2xl text-sop-neutral-700">
        คำแนะนำและข้อมูลเกี่ยวกับยาสัตว์ การดูแลสุขภาพสัตว์เลี้ยง และการเลือกซื้อสินค้าบน Sopet
      </p>

      {items.length === 0 ? (
        <p className="mt-8 text-sop-neutral-600">ยังไม่มีบทความที่เผยแพร่</p>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((post) => (
            <BlogPostCard key={post.id} post={post} />
          ))}
        </div>
      )}

      <BlogListingPagination currentPage={pagination.page} totalPages={pagination.totalPages} />
    </main>
  );
}
