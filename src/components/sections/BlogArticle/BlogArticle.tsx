import type { ReactNode } from 'react';
import Link from 'next/link';

import { BlogMarkdownContent } from '@/components/molecules/BlogMarkdownContent/BlogMarkdownContent';
import { BlogCoverMedia } from '@/components/organisms/BlogPostCard/BlogCoverMedia';
import { BlogArticleBreadcrumbs } from '@/components/sections/BlogArticle/BlogArticleBreadcrumbs';
import { BlogRelatedPosts } from '@/components/sections/BlogArticle/BlogRelatedPosts';
import { BlogTableOfContents } from '@/components/sections/BlogArticle/BlogTableOfContents';
import { formatBlogPublishedDate } from '@/lib/blog/formatPublishedDate';
import { mergeBlogKeywords } from '@/lib/blog/mergeKeywords';
import {
  estimateBlogReadingTimeMinutes,
  extractBlogTocHeadings,
  formatBlogReadingTimeLabel,
} from '@/lib/blog/markdownUtils';
import type { BlogPostCard as BlogPostCardData } from '@/lib/seo/fetch';
import { BlogRelatedLinkKind } from '@/lib/graphql/generated/graphql';
import { cn } from '@/lib/utils';

type BlogArticlePost = {
  title: string;
  excerpt: string;
  bodyMarkdown: string;
  publishedAt?: string | null;
  coverImageUrl?: string | null;
  authorName?: string | null;
  tags?: string[];
  autoTags?: string[];
  faqs?: Array<{ question: string; answer: string }>;
  relatedLinks?: Array<{ type: BlogRelatedLinkKind; title: string; href: string }>;
};

type BlogArticleProps = {
  post: BlogArticlePost;
  coverUrl: string | null;
  relatedPosts: BlogPostCardData[];
};

const ARTICLE_PADDING = 'px-5 py-6 sm:px-8 sm:py-7 md:px-10 md:py-8';

function relatedLinkTypeLabel(type: BlogRelatedLinkKind): string {
  return type === BlogRelatedLinkKind.Blog ? 'บทความ' : 'สินค้า';
}

function ArticleAsideSection({
  id,
  title,
  children,
  className,
}: {
  id: string;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn('border-t border-sop-neutral-grayalpha-100 pt-8 md:pt-10', className)}
    >
      <h2 id={id} className="sop-headline-sm-medium text-sop-neutral-gray-200">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function BlogArticle({ post, coverUrl, relatedPosts }: BlogArticleProps) {
  const publishedLabel = formatBlogPublishedDate(post.publishedAt);
  const readingMinutes = estimateBlogReadingTimeMinutes(post.bodyMarkdown);
  const readingLabel = formatBlogReadingTimeLabel(readingMinutes);
  const tocHeadings = extractBlogTocHeadings(post.bodyMarkdown);
  const authorLabel = post.authorName?.trim() || 'Sopet';
  const keywordTags = mergeBlogKeywords(post.tags ?? [], post.autoTags ?? []);
  const curatedLinks = post.relatedLinks ?? [];
  const faqs = post.faqs ?? [];

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 md:py-10">
      <div className="flex flex-col gap-6 md:gap-8">
        <BlogArticleBreadcrumbs title={post.title} />

        <article className="overflow-hidden rounded-sop-28 border border-sop-neutral-grayalpha-100 bg-sop-base-white/90 shadow-sm">
          {coverUrl ? (
            <div
              className={cn(
                'relative w-full overflow-hidden bg-sop-primary-100',
                'aspect-[16/10] max-h-[min(17.5rem,52vw)] sm:max-h-72 md:max-h-80',
              )}
            >
              <BlogCoverMedia
                coverUrl={coverUrl}
                title={post.title}
                sizes="(max-width: 896px) 100vw, 768px"
                className="absolute inset-0"
                priority
              />
            </div>
          ) : null}

          <header className={ARTICLE_PADDING}>
            <p className="sop-body-sm-medium text-sop-primary-600">คลังความรู้ Sopet</p>

            <h1 className="mt-2 text-balance sop-display-sm-bold text-sop-neutral-gray-200 md:mt-3">
              {post.title}
            </h1>

            <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 sop-body-sm-regular text-sop-neutral-gray-400">
              {publishedLabel ? (
                <time
                  className="inline-flex rounded-sop-100px bg-sop-neutral-gray-500 px-2.5 py-0.5 sop-body-2xs-medium text-sop-neutral-gray-300"
                  dateTime={post.publishedAt ?? undefined}
                >
                  {publishedLabel}
                </time>
              ) : null}
              <span>โดย {authorLabel}</span>
              <span className="text-sop-neutral-gray-500" aria-hidden="true">
                ·
              </span>
              <span>{readingLabel}</span>
            </p>

            {post.excerpt ? (
              <p className="mt-5 max-w-2xl text-pretty sop-body-md-regular leading-relaxed text-sop-neutral-gray-300">
                {post.excerpt}
              </p>
            ) : null}

            {keywordTags.length > 0 ? (
              <div className="mt-6 md:mt-7">
                <p className="mb-2.5 sop-body-xs-medium text-sop-neutral-gray-400">แท็ก</p>
                <ul className="flex flex-wrap gap-2" aria-label="แท็กบทความ">
                  {keywordTags.map((tag) => (
                    <li key={tag}>
                      <span className="inline-flex max-w-[14rem] truncate rounded-sop-100px border border-sop-neutral-grayalpha-100 bg-sop-primary-100 px-2.5 py-0.5 sop-body-2xs-regular text-sop-primary-700 sm:max-w-xs">
                        {tag}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </header>

          <div className="border-t border-sop-neutral-grayalpha-100">
            <div className={cn(ARTICLE_PADDING, 'space-y-8 md:space-y-10')}>
              <div className="w-full">
                <BlogTableOfContents headings={tocHeadings} />
                <BlogMarkdownContent description={post.bodyMarkdown} />
              </div>

              {curatedLinks.length > 0 ? (
                <ArticleAsideSection id="blog-curated-links-heading" title="ลิงก์ที่เกี่ยวข้อง">
                  <ul className="mt-5 w-full space-y-3">
                    {curatedLinks.map((link) => (
                      <li key={`${link.type}-${link.href}`}>
                        <Link
                          href={link.href}
                          className="group flex items-center gap-3 rounded-sop-16 border border-sop-neutral-grayalpha-100 px-4 py-3 transition-colors hover:border-sop-primary-300 hover:bg-sop-primary-100/60"
                        >
                          <span className="line-clamp-2 min-w-0 flex-1 sop-body-sm-regular leading-snug text-sop-neutral-gray-200 group-hover:text-sop-primary-700">
                            {link.title}
                          </span>
                          <span
                            className="shrink-0 rounded-sop-100px bg-sop-neutral-gray-500 px-2 py-0.5 sop-body-2xs-medium text-sop-neutral-gray-300"
                            aria-hidden="true"
                          >
                            {relatedLinkTypeLabel(link.type)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </ArticleAsideSection>
              ) : null}

              {faqs.length > 0 ? (
                <ArticleAsideSection id="blog-faq-heading" title="คำถามที่พบบ่อย">
                  <dl className="mt-5 w-full divide-y divide-sop-neutral-grayalpha-100 overflow-hidden rounded-sop-20 border border-sop-neutral-grayalpha-100">
                    {faqs.map((item) => (
                      <div
                        key={item.question}
                        className="bg-sop-base-white px-4 py-4 md:px-5 md:py-5"
                      >
                        <dt className="sop-body-md-medium text-sop-neutral-gray-200">
                          {item.question}
                        </dt>
                        <dd className="mt-2 text-pretty sop-body-sm-regular leading-relaxed text-sop-neutral-gray-300">
                          {item.answer}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </ArticleAsideSection>
              ) : null}
            </div>
          </div>
        </article>

        <BlogRelatedPosts posts={relatedPosts} />

        <div className="flex justify-center pt-2">
          <Link
            href="/blog"
            className="inline-flex items-center justify-center rounded-sop-100px border border-sop-primary-300 bg-sop-base-white px-6 py-2.5 sop-body-sm-medium text-sop-primary-700 shadow-sm transition-colors hover:border-sop-primary-500 hover:bg-sop-primary-100"
          >
            กลับไปหน้าบทความ
          </Link>
        </div>
      </div>
    </main>
  );
}
