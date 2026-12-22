import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { BlogPostCard } from '@/components/organisms/BlogPostCard/BlogPostCard';
import type { BlogPostCard as BlogPostCardData } from '@/lib/seo/fetch';

vi.mock('next/image', () => ({
  default: (props: { alt: string }) => {
    // eslint-disable-next-line @next/next/no-img-element -- test stub
    return <img alt={props.alt} />;
  },
}));

function buildPost(overrides: Partial<BlogPostCardData> = {}): BlogPostCardData {
  return {
    id: 'post-1',
    title: 'ยาหมัดสำหรับสุนัข',
    slug: 'flea-dog',
    excerpt: 'สรุปสั้นเกี่ยวกับยาหมัด',
    coverImageUrl: 'https://cdn.example/cover.webp',
    publishedAt: '2026-01-15T00:00:00.000Z',
    updatedAt: '2026-01-16T00:00:00.000Z',
    ...overrides,
  };
}

describe('BlogPostCard', () => {
  it('renders title, excerpt, read-more link, and article heading', () => {
    render(<BlogPostCard post={buildPost()} />);

    expect(
      screen.getByRole('heading', { level: 2, name: 'ยาหมัดสำหรับสุนัข' }),
    ).toBeInTheDocument();
    expect(screen.getByText('สรุปสั้นเกี่ยวกับยาหมัด')).toBeInTheDocument();
    const cardLink = screen.getByRole('link', { name: /ยาหมัดสำหรับสุนัข/ });
    expect(cardLink).toHaveAttribute('href', '/blog/flea-dog');
    expect(screen.getByRole('img', { name: 'ยาหมัดสำหรับสุนัข' })).toBeInTheDocument();
  });

  it('renders branded placeholder when cover image is missing', () => {
    render(<BlogPostCard post={buildPost({ coverImageUrl: null })} />);

    expect(screen.getByText('Sopet')).toBeInTheDocument();
  });
});
