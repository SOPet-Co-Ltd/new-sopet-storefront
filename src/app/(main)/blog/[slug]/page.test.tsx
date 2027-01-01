import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  notFound: vi.fn(),
}));

vi.mock('next/image', () => ({
  default: (props: { alt: string }) => {
    // eslint-disable-next-line @next/next/no-img-element -- test stub
    return <img alt={props.alt} />;
  },
}));

let lastJsonLd: unknown;

vi.mock('@/components/seo/JsonLdScript', () => ({
  JsonLdScript: ({ data }: { data: unknown }) => {
    lastJsonLd = data;
    return null;
  },
}));

vi.mock('@/components/molecules/BlogMarkdownContent/BlogMarkdownContent', () => ({
  BlogMarkdownContent: ({ description }: { description: string }) => <p>{description}</p>,
}));

const fetchBlogPostBySlug = vi.fn();
const fetchBlogPosts = vi.fn();

vi.mock('@/lib/seo/fetch', () => ({
  fetchBlogPostBySlug: (...args: unknown[]) => fetchBlogPostBySlug(...args),
  fetchBlogPosts: (...args: unknown[]) => fetchBlogPosts(...args),
}));

const basePost = {
  id: 'post-1',
  title: 'ยาหมัดสำหรับสุนัข',
  slug: 'flea-dog',
  excerpt: 'สรุปสั้น',
  bodyMarkdown: 'เนื้อหาบทความ',
  coverImageUrl: null,
  publishedAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
  tags: [] as string[],
  autoTags: [] as string[],
  authorName: 'Sopet',
  seoTitle: null,
  seoDescription: null,
  faqs: [] as Array<{ question: string; answer: string }>,
  customJsonLd: null as string | null,
  relatedLinks: [] as Array<{ type: string; title: string; href: string }>,
};

describe('BlogPostPage', () => {
  beforeEach(() => {
    lastJsonLd = undefined;
    fetchBlogPostBySlug.mockReset();
    fetchBlogPosts.mockReset();
    fetchBlogPosts.mockResolvedValue({
      items: [],
      pagination: { page: 1, limit: 8, total: 0, totalPages: 1 },
    });
  });

  it('renders article hierarchy with breadcrumbs, metadata, and body', async () => {
    fetchBlogPostBySlug.mockResolvedValue(basePost);

    const BlogPostPage = (await import('./page')).default;
    const jsx = await BlogPostPage({ params: Promise.resolve({ slug: 'flea-dog' }) });
    render(jsx);

    const heading = screen.getByRole('heading', { level: 1, name: 'ยาหมัดสำหรับสุนัข' });
    const breadcrumb = screen.getByRole('navigation', { name: 'breadcrumb' });
    expect(within(breadcrumb).getByRole('link', { name: 'บทความ' })).toHaveAttribute(
      'href',
      '/blog',
    );
    expect(screen.getByText('เนื้อหาบทความ')).toBeInTheDocument();
    expect(screen.getByText(/อ่านประมาณ \d+ นาที/)).toBeInTheDocument();
    expect(screen.getByText('โดย Sopet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'กลับไปหน้าบทความ' })).toHaveAttribute('href', '/blog');
    expect(screen.getByText('คลังความรู้ Sopet')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'บทความ' })).toHaveLength(1);

    expect(screen.getByText('1 มกราคม 2569')).toBeInTheDocument();
    expect(heading).toBeInTheDocument();
  });

  it('renders related posts excluding the current article', async () => {
    fetchBlogPostBySlug.mockResolvedValue(basePost);
    fetchBlogPosts.mockResolvedValue({
      items: [
        basePost,
        {
          ...basePost,
          id: 'post-2',
          title: 'อาหารสุนัข',
          slug: 'dog-food',
          excerpt: 'คำแนะนำอาหาร',
        },
      ],
      pagination: { page: 1, limit: 8, total: 2, totalPages: 1 },
    });

    const BlogPostPage = (await import('./page')).default;
    const jsx = await BlogPostPage({ params: Promise.resolve({ slug: 'flea-dog' }) });
    render(jsx);

    expect(screen.getByRole('heading', { name: 'บทความที่เกี่ยวข้อง' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'อาหารสุนัข' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'ยาหมัดสำหรับสุนัข' })).not.toBeInTheDocument();
  });

  it('renders tags, curated links, and FAQ while emitting FAQPage JSON-LD', async () => {
    fetchBlogPostBySlug.mockResolvedValue({
      ...basePost,
      tags: ['สุนัข'],
      autoTags: ['ยาหมัด'],
      relatedLinks: [{ type: 'BLOG', title: 'อาหารสุนัข', href: '/blog/dog-food' }],
      faqs: [{ question: 'ใช้อย่างไร?', answer: 'ตามคำแนะนำสัตวแพทย์' }],
    });

    const BlogPostPage = (await import('./page')).default;
    const jsx = await BlogPostPage({ params: Promise.resolve({ slug: 'flea-dog' }) });
    render(jsx);

    expect(screen.getByText('แท็ก')).toBeInTheDocument();
    expect(screen.getByText('สุนัข')).toBeInTheDocument();
    expect(screen.getByText('ยาหมัด')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'อาหารสุนัข' })).toHaveAttribute(
      'href',
      '/blog/dog-food',
    );
    expect(
      within(screen.getByRole('region', { name: 'ลิงก์ที่เกี่ยวข้อง' })).getByText('บทความ'),
    ).toBeInTheDocument();
    expect(screen.getByText('ใช้อย่างไร?')).toBeInTheDocument();
    expect(screen.getByText('ตามคำแนะนำสัตวแพทย์')).toBeInTheDocument();

    const blocks = lastJsonLd as Array<Record<string, unknown>>;
    expect(blocks.some((block) => block['@type'] === 'FAQPage')).toBe(true);
  });

  it('omits FAQPage JSON-LD when there are no FAQs', async () => {
    fetchBlogPostBySlug.mockResolvedValue(basePost);

    const BlogPostPage = (await import('./page')).default;
    const jsx = await BlogPostPage({ params: Promise.resolve({ slug: 'flea-dog' }) });
    render(jsx);

    const blocks = lastJsonLd as Array<Record<string, unknown>>;
    expect(blocks.some((block) => block['@type'] === 'FAQPage')).toBe(false);
  });

  it('uses SEO title and description in generateMetadata when provided', async () => {
    fetchBlogPostBySlug.mockResolvedValue({
      ...basePost,
      seoTitle: 'SEO headline',
      seoDescription: 'SEO description text',
    });

    const { generateMetadata } = await import('./page');
    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: 'flea-dog' }),
    });

    expect(metadata.title).toContain('SEO headline');
    expect(metadata.description).toContain('SEO description text');
  });

  it('appends valid customJsonLd entries after system JSON-LD blocks', async () => {
    fetchBlogPostBySlug.mockResolvedValue({
      ...basePost,
      customJsonLd: JSON.stringify([
        { '@context': 'https://schema.org', '@type': 'VideoObject', name: 'Vet Clip' },
        { '@type': 'ItemList', itemListElement: [] },
      ]),
    });

    const BlogPostPage = (await import('./page')).default;
    const jsx = await BlogPostPage({ params: Promise.resolve({ slug: 'flea-dog' }) });
    render(jsx);

    const blocks = lastJsonLd as Array<Record<string, unknown>>;
    expect(blocks.map((block) => block['@type'])).toEqual([
      'BlogPosting',
      'BreadcrumbList',
      'VideoObject',
      'ItemList',
    ]);
  });

  it('ignores malformed customJsonLd and still renders the article normally', async () => {
    fetchBlogPostBySlug.mockResolvedValue({
      ...basePost,
      customJsonLd: '{invalid json',
    });

    const BlogPostPage = (await import('./page')).default;
    const jsx = await BlogPostPage({ params: Promise.resolve({ slug: 'flea-dog' }) });
    render(jsx);

    expect(
      screen.getByRole('heading', { level: 1, name: 'ยาหมัดสำหรับสุนัข' }),
    ).toBeInTheDocument();
    const blocks = lastJsonLd as Array<Record<string, unknown>>;
    expect(blocks.map((block) => block['@type'])).toEqual(['BlogPosting', 'BreadcrumbList']);
  });
});
