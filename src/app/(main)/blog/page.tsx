import type { Metadata } from 'next';

import { BlogListing } from '@/components/sections/BlogListing/BlogListing';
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
    return <BlogListing items={[]} currentPage={currentPage} totalPages={1} error />;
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
    <>
      {jsonLd.length > 0 ? <JsonLdScript data={jsonLd} /> : null}
      <BlogListing items={items} currentPage={pagination.page} totalPages={pagination.totalPages} />
    </>
  );
}
