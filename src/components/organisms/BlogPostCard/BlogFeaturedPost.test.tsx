import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { BlogFeaturedPost } from '@/components/organisms/BlogPostCard/BlogFeaturedPost';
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
    coverImageUrl: null,
    publishedAt: '2026-01-15T00:00:00.000Z',
    updatedAt: '2026-01-16T00:00:00.000Z',
    ...overrides,
  };
}

describe('BlogFeaturedPost', () => {
  it('wraps the featured card in one article link to the post', () => {
    render(<BlogFeaturedPost post={buildPost()} />);

    const articleLink = screen.getByRole('link', { name: /ยาหมัดสำหรับสุนัข/ });
    expect(articleLink).toHaveAttribute('href', '/blog/flea-dog');
    expect(screen.getByText('อ่านต่อ')).toBeInTheDocument();
    expect(articleLink).toContainElement(screen.getByText('สรุปสั้นเกี่ยวกับยาหมัด'));
  });
});
