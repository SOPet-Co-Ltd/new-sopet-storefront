import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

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
    }
  });
});
