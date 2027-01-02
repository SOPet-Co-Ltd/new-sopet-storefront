import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { decodeRouteParam } from '@/lib/routing/categoryRoutes';
import { CATEGORY_COPY_BY_SLUG, getCategoryCopy } from '@/lib/seo/category-copy';
import { CategoryIntroCopy } from './CategoryIntroCopy';

describe('CategoryIntroCopy', () => {
  it('renders the heading and every paragraph as plain text', () => {
    render(
      <CategoryIntroCopy
        copy={{
          heading: 'ยากำจัดเห็บหมัดสำหรับสุนัขและแมว',
          paragraphs: ['ย่อหน้าแรก', 'ย่อหน้าที่สอง'],
        }}
      />,
    );

    expect(
      screen.getByRole('heading', { level: 2, name: 'ยากำจัดเห็บหมัดสำหรับสุนัขและแมว' }),
    ).toBeTruthy();
    expect(screen.getByText('ย่อหน้าแรก')).toBeTruthy();
    expect(screen.getByText('ย่อหน้าที่สอง')).toBeTruthy();
  });
});

describe('getCategoryCopy', () => {
  it('returns undefined for a category without approved copy', () => {
    expect(getCategoryCopy('no-copy-category')).toBeUndefined();
  });

  it('keeps every configured entry complete', () => {
    for (const [slug, copy] of Object.entries(CATEGORY_COPY_BY_SLUG)) {
      expect(copy.heading.trim(), slug).not.toBe('');
      expect(copy.paragraphs.length, slug).toBeGreaterThan(0);
      for (const paragraph of copy.paragraphs) {
        expect(paragraph.trim(), slug).not.toBe('');
      }
    }
  });

  it('finds the copy from the slug in a category URL', () => {
    for (const slug of Object.keys(CATEGORY_COPY_BY_SLUG)) {
      const fromUrl = decodeRouteParam(encodeURIComponent(slug));
      expect(getCategoryCopy(fromUrl), slug).toBe(CATEGORY_COPY_BY_SLUG[slug]);
    }
  });

  it('keeps meta descriptions short enough for search results', () => {
    for (const [slug, copy] of Object.entries(CATEGORY_COPY_BY_SLUG)) {
      expect(copy.metaDescription?.length ?? 0, slug).toBeLessThanOrEqual(160);
    }
  });

  // Saying that something cures, relieves or works best counts as an efficacy claim.
  it('makes no efficacy claims', () => {
    const claims = /รักษา|บรรเทา|หายขาด|ดีที่สุด|ได้ผล|ประสิทธิภาพ|ช่วยลด|แก้คัน|แก้ปวด|ปลอดภัย/;
    for (const [slug, copy] of Object.entries(CATEGORY_COPY_BY_SLUG)) {
      const text = [copy.heading, ...copy.paragraphs, copy.metaDescription ?? ''].join(' ');
      expect(text, slug).not.toMatch(claims);
    }
  });
});
