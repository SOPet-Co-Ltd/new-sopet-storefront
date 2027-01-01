import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';

import { BlogArticle } from '@/components/sections/BlogArticle/BlogArticle';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { mergeBlogKeywords } from '@/lib/blog/mergeKeywords';
import { decodeBlogSlugParam, buildBlogPostHref } from '@/lib/routing/blogRoutes';
import { fetchBlogPostBySlug, fetchBlogPosts } from '@/lib/seo/fetch';
import {
  buildBreadcrumbJsonLd,
  buildBlogPostingJsonLd,
  buildFaqJsonLd,
  parseCustomBlogJsonLd,
} from '@/lib/seo/json-ld';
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
    seoTitle: post.seoTitle,
    seoDescription: post.seoDescription,
  });
}

export default async function BlogPostPage({ params }: Props) {
  const { slug: rawSlug } = await params;
  const post = await loadBlogPost(rawSlug);

  if (!post) {
    notFound();
  }

  const relatedConnection = await fetchBlogPosts(1, 8);
  const relatedPosts =
    relatedConnection?.items.filter((item) => item.slug !== post.slug).slice(0, 3) ?? [];

  const canonicalPath = buildBlogPostHref(post.slug);
  const canonicalUrl = buildAbsoluteUrl(canonicalPath);
  const coverUrl = resolveAbsoluteImageUrl(post.coverImageUrl);
  const metaDescription = post.seoDescription?.trim() || post.excerpt;
  const keywords = mergeBlogKeywords(post.tags ?? [], post.autoTags ?? []);
  const faqItems = (post.faqs ?? []).map((row) => ({
    question: row.question,
    answer: row.answer,
  }));

  const jsonLd = [
    buildBlogPostingJsonLd({
      title: post.title,
      description: metaDescription,
      url: canonicalUrl,
      coverImageUrl: post.coverImageUrl,
      publishedAt: post.publishedAt,
      updatedAt: post.updatedAt,
      authorName: post.authorName,
      keywords,
    }),
    buildBreadcrumbJsonLd([
      { name: 'หน้าแรก', url: buildAbsoluteUrl('/') },
      { name: 'บทความ', url: buildAbsoluteUrl('/blog') },
      { name: post.title, url: canonicalUrl },
    ]),
    ...(faqItems.length > 0 ? [buildFaqJsonLd(faqItems)] : []),
    ...parseCustomBlogJsonLd(post.customJsonLd),
  ];

  return (
    <>
      <JsonLdScript data={jsonLd} />
      <BlogArticle post={post} coverUrl={coverUrl ?? null} relatedPosts={relatedPosts} />
    </>
  );
}
