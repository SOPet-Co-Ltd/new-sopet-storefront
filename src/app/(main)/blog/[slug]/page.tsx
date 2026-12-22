import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { cache } from 'react';

import { BlogMarkdownContent } from '@/components/molecules/BlogMarkdownContent/BlogMarkdownContent';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { decodeBlogSlugParam, buildBlogPostHref } from '@/lib/routing/blogRoutes';
import { fetchBlogPostBySlug } from '@/lib/seo/fetch';
import { buildBreadcrumbJsonLd, buildBlogPostingJsonLd } from '@/lib/seo/json-ld';
import {
  buildAbsoluteUrl,
  buildBlogPostMetadata,
  resolveAbsoluteImageUrl,
} from '@/lib/seo/metadata';

export const revalidate = 60;

type Props = {
  params: Promise<{ slug: string }>;
};

const loadBlogPost = cache(async (slugParam: string) => {
  const slug = decodeBlogSlugParam(slugParam);
  return fetchBlogPostBySlug(slug);
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const post = await loadBlogPost(rawSlug);

  if (!post) {
    return {
      title: 'ไม่พบบทความ',
      robots: { index: false, follow: false },
    };
  }

  return buildBlogPostMetadata({
    title: post.title,
    excerpt: post.excerpt,
    slug: post.slug,
    coverImageUrl: post.coverImageUrl,
  });
}

function formatPublishedDate(value: string | null | undefined): string | null {
  if (!value) return null;
  return new Date(value).toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export default async function BlogPostPage({ params }: Props) {
  const { slug: rawSlug } = await params;
  const post = await loadBlogPost(rawSlug);

  if (!post) {
    notFound();
  }

  const canonicalPath = buildBlogPostHref(post.slug);
  const canonicalUrl = buildAbsoluteUrl(canonicalPath);
  const coverUrl = resolveAbsoluteImageUrl(post.coverImageUrl);
  const publishedLabel = formatPublishedDate(post.publishedAt);

  const jsonLd = [
    buildBlogPostingJsonLd({
      title: post.title,
      description: post.excerpt,
      url: canonicalUrl,
      coverImageUrl: post.coverImageUrl,
      publishedAt: post.publishedAt,
      updatedAt: post.updatedAt,
    }),
    buildBreadcrumbJsonLd([
      { name: 'หน้าแรก', url: buildAbsoluteUrl('/') },
      { name: 'บทความ', url: buildAbsoluteUrl('/blog') },
      { name: post.title, url: canonicalUrl },
    ]),
  ];

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <JsonLdScript data={jsonLd} />
      <article>
        {publishedLabel ? (
          <time className="text-sm text-sop-neutral-500" dateTime={post.publishedAt ?? undefined}>
            {publishedLabel}
          </time>
        ) : null}
        <h1 className="mt-2 text-3xl font-semibold text-sop-neutral-900">{post.title}</h1>
        <p className="mt-3 text-lg text-sop-neutral-700">{post.excerpt}</p>

        {coverUrl ? (
          <div className="relative mt-6 aspect-[16/9] w-full overflow-hidden rounded-2xl bg-sop-primary-100">
            <Image
              src={coverUrl}
              alt=""
              fill
              priority
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 768px"
              unoptimized
            />
          </div>
        ) : null}

        <div className="prose-blog mt-8 max-w-none">
          <BlogMarkdownContent description={post.bodyMarkdown} />
        </div>
      </article>
    </main>
  );
}
