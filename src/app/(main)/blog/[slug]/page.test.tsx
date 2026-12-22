import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  notFound: vi.fn(),
}));

vi.mock('@/components/seo/JsonLdScript', () => ({
  JsonLdScript: () => null,
}));

vi.mock('@/components/molecules/BlogMarkdownContent/BlogMarkdownContent', () => ({
  BlogMarkdownContent: ({ description }: { description: string }) => <p>{description}</p>,
}));

const fetchBlogPostBySlug = vi.fn();

vi.mock('@/lib/seo/fetch', () => ({
  fetchBlogPostBySlug: (...args: unknown[]) => fetchBlogPostBySlug(...args),
}));

describe('BlogPostPage', () => {
  beforeEach(() => {
    fetchBlogPostBySlug.mockReset();
  });

  it('renders article title and body when post exists', async () => {
    fetchBlogPostBySlug.mockResolvedValue({
      id: 'post-1',
      title: 'ยาหมัดสำหรับสุนัข',
      slug: 'flea-dog',
      excerpt: 'สรุปสั้น',
      bodyMarkdown: 'เนื้อหาบทความ',
      coverImageUrl: null,
      publishedAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    });

    const BlogPostPage = (await import('./page')).default;
    const jsx = await BlogPostPage({ params: Promise.resolve({ slug: 'flea-dog' }) });
    render(jsx);

    expect(
      screen.getByRole('heading', { level: 1, name: 'ยาหมัดสำหรับสุนัข' }),
    ).toBeInTheDocument();
    expect(screen.getByText('เนื้อหาบทความ')).toBeInTheDocument();
  });
});
