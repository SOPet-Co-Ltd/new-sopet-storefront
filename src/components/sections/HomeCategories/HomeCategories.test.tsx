import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HomeCategories } from '@/components/sections/HomeCategories';
import { createApolloTestWrapper } from '@/test/createApolloTestWrapper';

// Regression test for SP40-Task-009 / Category-Home-01:
// 1. Touch devices must allow vertical page scrolling when swiping on category cards (no touch-pan-x).
// 2. CategoryCard decorative circle must render behind the image and text (z-0 vs z-10).

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('next/image', () => ({
  default: ({ src, alt, ...props }: { src: string; alt: string; [key: string]: unknown }) => (
    <img src={src} alt={alt} {...props} />
  ),
}));

function buildCategories(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    __typename: 'CategoryType' as const,
    id: `cat-${index + 1}`,
    name: `หมวดหมู่ ${index + 1}`,
    slug: `category-${index + 1}`,
    imageUrl: `https://example.com/category-${index + 1}.jpg`,
  }));
}

describe('HomeCategories mobile scroll & CategoryCard layering (SP40-Task-009)', () => {
  it('does not restrict touch gestures to horizontal-only panning on mobile (Category-Home-01)', () => {
    const categories = buildCategories(6);

    render(<HomeCategories initialCategories={categories} />, {
      wrapper: createApolloTestWrapper(),
    });

    const firstLink = screen.getByRole('link', { name: 'ดูหมวดหมู่ หมวดหมู่ 1' });
    const scroller = firstLink.closest('div')?.parentElement;

    expect(scroller).toBeTruthy();
    expect(scroller).toHaveClass('max-md:overflow-x-auto');
    expect(scroller).not.toHaveClass('max-md:touch-pan-x');
    expect(scroller).not.toHaveClass('touch-pan-x');
  });

  it('does not restrict touch gestures to horizontal-only panning when >10 categories scroll horizontally', () => {
    const categories = buildCategories(12);

    render(<HomeCategories initialCategories={categories} />, {
      wrapper: createApolloTestWrapper(),
    });

    const firstLink = screen.getByRole('link', { name: 'ดูหมวดหมู่ หมวดหมู่ 1' });
    const scroller = firstLink.closest('div')?.parentElement;

    expect(scroller).toBeTruthy();
    expect(scroller).toHaveClass('md:overflow-x-auto');
    expect(scroller).not.toHaveClass('max-md:touch-pan-x');
    expect(scroller).not.toHaveClass('md:touch-pan-x');
  });

  it('layers the decorative circle behind the category image and label', () => {
    const categories = buildCategories(1);

    render(<HomeCategories initialCategories={categories} />, {
      wrapper: createApolloTestWrapper(),
    });

    const link = screen.getByRole('link', { name: 'ดูหมวดหมู่ หมวดหมู่ 1' });
    const label = screen.getByText('หมวดหมู่ 1');
    const imageWrapper = screen.getByAltText('หมวดหมู่ - หมวดหมู่ 1').parentElement;
    const decorativeCircle = link.querySelector('.rounded-full');

    expect(decorativeCircle).toBeTruthy();
    expect(decorativeCircle).toHaveClass('z-0', 'pointer-events-none');
    expect(label).toHaveClass('relative', 'z-10');
    expect(imageWrapper).toHaveClass('relative', 'z-10');
  });
});
