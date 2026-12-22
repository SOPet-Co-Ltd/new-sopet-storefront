import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { BlogArticle } from '@/components/sections/BlogArticle/BlogArticle';
import { BlogRelatedLinkKind } from '@/lib/graphql/generated/graphql';

vi.mock('next/image', () => ({
  default: (props: { alt: string }) => {
    // eslint-disable-next-line @next/next/no-img-element -- test stub
    return <img alt={props.alt} />;
  },
}));

vi.mock('@/components/molecules/BlogMarkdownContent/BlogMarkdownContent', () => ({
  BlogMarkdownContent: ({ description }: { description: string }) => <p>{description}</p>,
}));

const basePost = {
  title: 'ยาหมัดสำหรับสุนัข',
  excerpt: 'สรุปสั้น',
  bodyMarkdown: 'เนื้อหาบทความ',
  publishedAt: '2026-01-01T00:00:00.000Z',
  coverImageUrl: null,
  authorName: 'Sopet',
  tags: ['สุนัข'],
  autoTags: [],
  faqs: [{ question: 'ใช้อย่างไร?', answer: 'ตามคำแนะนำสัตวแพทย์' }],
  relatedLinks: [
    {
      type: BlogRelatedLinkKind.Product,
      title: 'สินค้าตัวอย่างชื่อยาวมากที่ควรถูกตัด',
      href: '/product/example',
    },
  ],
};

describe('BlogArticle', () => {
  it('shows curated link type badge separate from the title link', () => {
    render(<BlogArticle post={basePost} coverUrl={null} relatedPosts={[]} />);

    expect(screen.getByRole('link', { name: /สินค้าตัวอย่าง/ })).toHaveAttribute(
      'href',
      '/product/example',
    );
    expect(screen.getByText('สินค้า', { selector: 'span' })).toBeInTheDocument();
  });
});
