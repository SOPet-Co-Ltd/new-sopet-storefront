import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/components/seo/JsonLdScript', () => ({
  JsonLdScript: () => null,
}));

const fetchBlogPosts = vi.fn();

vi.mock('@/lib/seo/fetch', () => ({
  fetchBlogPosts: (...args: unknown[]) => fetchBlogPosts(...args),
}));

describe('BlogIndexPage', () => {
  beforeEach(() => {
    fetchBlogPosts.mockReset();
  });

  it('renders listing with JSON-LD on page 1 when posts load', async () => {
    fetchBlogPosts.mockResolvedValue({
      items: [
        {
          id: 'post-1',
          title: 'test',
          slug: 'test',
          excerpt: 'this is test description',
          coverImageUrl: null,
          publishedAt: '2026-12-22T00:00:00.000Z',
          updatedAt: '2026-12-22T00:00:00.000Z',
        },
      ],
      pagination: { page: 1, limit: 12, total: 1, totalPages: 1 },
    });

    const BlogIndexPage = (await import('./page')).default;
    const jsx = await BlogIndexPage({ searchParams: Promise.resolve({}) });
    render(jsx);

    expect(screen.getByRole('heading', { level: 1, name: 'บทความ' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'บทความแนะนำ' })).toBeInTheDocument();
  });

  it('renders error state when fetch fails', async () => {
    fetchBlogPosts.mockResolvedValue(null);

    const BlogIndexPage = (await import('./page')).default;
    const jsx = await BlogIndexPage({ searchParams: Promise.resolve({}) });
    render(jsx);

    expect(screen.getByRole('status')).toHaveTextContent('ไม่สามารถโหลดบทความได้ในขณะนี้');
  });
});
