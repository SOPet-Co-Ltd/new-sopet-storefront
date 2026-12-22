import type { Components } from 'react-markdown';
import ReactMarkdown from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';

import { ProductMarkdownErrorBoundary } from '@/components/molecules/ProductMarkdownContent/ProductMarkdownErrorBoundary';
import { createBlogHeadingIdIterator } from '@/lib/blog/markdownUtils';

const blogDescriptionSanitizeSchema: typeof defaultSchema = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []), 'img', 'blockquote', 'hr', 'pre', 'code'],
  attributes: {
    ...defaultSchema.attributes,
    h2: [...(defaultSchema.attributes?.h2 ?? []), 'id'],
    h3: [...(defaultSchema.attributes?.h3 ?? []), 'id'],
    img: [
      ...(defaultSchema.attributes?.img ?? []),
      'src',
      'alt',
      'title',
      'width',
      'height',
      'loading',
      'className',
      'class',
    ],
    code: [...(defaultSchema.attributes?.code ?? []), 'className', 'class'],
    pre: [...(defaultSchema.attributes?.pre ?? []), 'className', 'class'],
  },
  protocols: {
    ...defaultSchema.protocols,
    src: ['http', 'https'],
    href: ['http', 'https', 'mailto'],
  },
};

function isAllowedImageSrc(src: string): boolean {
  return src.startsWith('https://') || src.startsWith('http://');
}

function hasHtmlMarkup(source: string): boolean {
  return /<[^>]+>/.test(source);
}

function createBlogMarkdownComponents(getHeadingId: () => string): Components {
  return {
    h2: ({ children }) => (
      <h2
        id={getHeadingId()}
        className="scroll-mt-24 mb-3 mt-10 text-balance first:mt-0 sop-headline-sm-medium text-sop-neutral-gray-200 md:mt-12 md:mb-4"
      >
        {children}
      </h2>
    ),
    h3: ({ children }) => (
      <h3
        id={getHeadingId()}
        className="scroll-mt-24 mb-2 mt-8 text-balance sop-body-lg-medium text-sop-neutral-gray-200 md:mb-3"
      >
        {children}
      </h3>
    ),
    p: ({ children }) => (
      <p className="mb-5 text-pretty last:mb-0 sop-body-md-regular leading-[1.75] text-sop-neutral-gray-300">
        {children}
      </p>
    ),
    ul: ({ children }) => (
      <ul className="mb-4 list-outside list-disc pl-5 last:mb-0 sop-body-md-regular text-sop-neutral-gray-300">
        {children}
      </ul>
    ),
    ol: ({ children }) => (
      <ol className="mb-4 list-outside list-decimal pl-5 last:mb-0 sop-body-md-regular text-sop-neutral-gray-300">
        {children}
      </ol>
    ),
    li: ({ children }) => (
      <li className="mb-1.5 sop-body-md-regular text-sop-neutral-gray-300">{children}</li>
    ),
    strong: ({ children }) => (
      <strong className="sop-body-md-medium text-sop-neutral-gray-200">{children}</strong>
    ),
    em: ({ children }) => <em className="italic text-sop-neutral-gray-300">{children}</em>,
    a: ({ children, href }) => {
      const isExternal = Boolean(href?.startsWith('http://') || href?.startsWith('https://'));
      return (
        <a
          href={href}
          className="text-sop-primary-600 underline underline-offset-2 hover:text-sop-primary-700"
          {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
          {children}
        </a>
      );
    },
    img: ({ src, alt }) => {
      if (!src || typeof src !== 'string' || !isAllowedImageSrc(src)) {
        return null;
      }
      return (
        // eslint-disable-next-line @next/next/no-img-element -- blog body uses dynamic CDN URLs
        <img
          src={src}
          alt={alt ?? ''}
          loading="lazy"
          className="mx-auto my-6 h-auto max-h-80 w-full rounded-sop-20 bg-sop-primary-100 object-contain object-center sm:max-h-96 md:my-8"
        />
      );
    },
    blockquote: ({ children }) => (
      <blockquote className="mb-4 border-l-4 border-sop-primary-300 pl-4 sop-body-md-regular italic text-sop-neutral-gray-300">
        {children}
      </blockquote>
    ),
    hr: () => <hr className="my-8 border-sop-neutral-grayalpha-100" />,
    pre: ({ children }) => (
      <pre className="mb-4 overflow-x-auto rounded-sop-16 bg-sop-neutral-gray-500 p-4 sop-body-sm-regular text-sop-neutral-gray-100">
        {children}
      </pre>
    ),
    code: ({ children, className }) => {
      const isBlock = Boolean(className);
      if (isBlock) {
        return <code className={className}>{children}</code>;
      }
      return (
        <code className="rounded bg-sop-neutral-gray-500 px-1.5 py-0.5 sop-body-sm-regular text-sop-neutral-gray-100">
          {children}
        </code>
      );
    },
  };
}

type BlogMarkdownContentProps = {
  description: string;
};

function BlogMarkdown({ description }: BlogMarkdownContentProps) {
  const getHeadingId = createBlogHeadingIdIterator(description);
  const components = createBlogMarkdownComponents(getHeadingId);

  return (
    <div data-testid="blog-markdown-content" className="w-full">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkBreaks]}
        rehypePlugins={
          hasHtmlMarkup(description)
            ? [rehypeRaw, [rehypeSanitize, blogDescriptionSanitizeSchema] as const]
            : [[rehypeSanitize, blogDescriptionSanitizeSchema] as const]
        }
        components={components}
      >
        {description}
      </ReactMarkdown>
    </div>
  );
}

export function BlogMarkdownContent({ description }: BlogMarkdownContentProps) {
  return (
    <ProductMarkdownErrorBoundary description={description}>
      <BlogMarkdown description={description} />
    </ProductMarkdownErrorBoundary>
  );
}
