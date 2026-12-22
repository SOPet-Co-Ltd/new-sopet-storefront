import { describe, expect, it } from 'vitest';

import { buildBlogPostListItemView } from '@/lib/blog/blogPostView';

describe('buildBlogPostListItemView', () => {
  it('normalizes href, cover URL, and published label once per card', () => {
    const view = buildBlogPostListItemView({
      id: '1',
      title: 'Title',
      slug: 'my-slug',
      excerpt: 'Excerpt',
      coverImageUrl: '/uploads/cover.webp',
      publishedAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    });

    expect(view.href).toBe('/blog/my-slug');
    expect(view.coverUrl).toMatch(/\/uploads\/cover\.webp$/);
    expect(view.publishedLabel).toBeTruthy();
  });
});
