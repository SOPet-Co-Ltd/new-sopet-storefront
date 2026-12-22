import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { BlogListing } from '@/components/sections/BlogListing/BlogListing';
import type { BlogPostCard as BlogPostCardData } from '@/lib/seo/fetch';

vi.mock('next/image', () => ({
  default: (props: { alt: string }) => {
    // eslint-disable-next-line @next/next/no-img-element -- test stub
    return <img alt={props.alt} />;
  },
}));

function buildPost(
  id: string,
  title: string,
  slug: string,
  overrides: Partial<BlogPostCardData> = {},
): BlogPostCardData {
  return {
    id,
    title,
    slug,
    excerpt: `Excerpt for ${title}`,
    coverImageUrl: null,
    publishedAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
    ...overrides,
  };
}

describe('BlogListing', () => {
  it('renders masthead with single h1 and breadcrumbs', () => {
    render(<BlogListing items={[]} currentPage={1} totalPages={1} />);

    expect(screen.getByRole('heading', { level: 1, name: 'บทความ' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'breadcrumb' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'หน้าแรก' })).toHaveAttribute('href', '/');
  });

  it('shows empty state when there are no posts', () => {
    render(<BlogListing items={[]} currentPage={1} totalPages={1} />);

    expect(screen.getByText('ยังไม่มีบทความที่เผยแพร่')).toBeInTheDocument();
  });

  it('shows error state', () => {
    render(<BlogListing items={[]} currentPage={1} totalPages={1} error />);

    expect(screen.getByRole('status')).toHaveTextContent('ไม่สามารถโหลดบทความได้ในขณะนี้');
  });

  it('features the first post on page 1 and lists the rest in the grid', () => {
    const items = [
      buildPost('1', 'Featured Post', 'featured-post'),
      buildPost('2', 'Grid Post', 'grid-post'),
    ];

    render(<BlogListing items={items} currentPage={1} totalPages={1} />);

    const featuredRegion = screen.getByRole('region', { name: 'บทความแนะนำ' });
    expect(
      within(featuredRegion).getByRole('heading', { level: 2, name: 'Featured Post' }),
    ).toBeInTheDocument();

    expect(screen.getByRole('heading', { level: 2, name: 'Grid Post' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'บทความเพิ่มเติม' })).toBeInTheDocument();
  });

  it('shows only the featured layout for a single post on page 1', () => {
    const items = [buildPost('1', 'Only Post', 'only-post')];

    render(<BlogListing items={items} currentPage={1} totalPages={1} />);

    expect(screen.getByRole('region', { name: 'บทความแนะนำ' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'บทความเพิ่มเติม' })).not.toBeInTheDocument();
  });

  it('uses a uniform grid on page 2 without a featured region', () => {
    const items = [buildPost('1', 'Page Two Post', 'page-two-post')];

    render(<BlogListing items={items} currentPage={2} totalPages={2} />);

    expect(screen.queryByRole('region', { name: 'บทความแนะนำ' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Page Two Post' })).toBeInTheDocument();
  });
});
