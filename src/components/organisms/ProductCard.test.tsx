import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ProductCard, {
  getProductCardCheapestVariantId,
  getProductCardCompareAtPrice,
  getProductCardDisplayPrice,
  type ProductCardProduct,
} from '@/components/organisms/ProductCard';

vi.mock('next/image', () => ({
  default: (props: { alt: string; src: string; onError?: () => void }) => {
    // eslint-disable-next-line @next/next/no-img-element -- test stub
    return <img alt={props.alt} src={props.src} onError={props.onError} />;
  },
}));

vi.mock('@/lib/catalog/prefetchProduct', () => ({
  prefetchProductById: vi.fn(),
}));

function buildProduct(overrides: Partial<ProductCardProduct> = {}): ProductCardProduct {
  return {
    id: 'prod-1',
    name: 'test',
    slug: 'test',
    basePrice: 0,
    compareAtPrice: null,
    thumbnailUrl: null,
    averageRating: 0,
    reviewCount: 0,
    soldCount: 0,
    store: { id: 'store-1', name: 'Test Store', slug: 'test-store' },
    variants: [],
    ...overrides,
  };
}

describe('getProductCardDisplayPrice', () => {
  it('returns the lowest positive variant price when basePrice is 0', () => {
    expect(
      getProductCardDisplayPrice({
        basePrice: 0,
        variants: [{ price: 250 }, { price: 180 }, { price: 320 }],
      }),
    ).toBe(180);
  });

  it('falls back to basePrice when there are no variants', () => {
    expect(getProductCardDisplayPrice({ basePrice: 890, variants: [] })).toBe(890);
  });

  it('ignores zero or missing variant prices', () => {
    expect(
      getProductCardDisplayPrice({
        basePrice: 50,
        variants: [{ price: 0 }, { price: 120 }, null],
      }),
    ).toBe(120);
  });
});

describe('getProductCardCheapestVariantId', () => {
  it('returns the id of the lowest positive-priced variant', () => {
    expect(
      getProductCardCheapestVariantId({
        variants: [
          { id: 'v1', price: 250 },
          { id: 'v2', price: 180 },
        ],
      }),
    ).toBe('v2');
  });

  it('returns null when there are no positive-priced variants', () => {
    expect(getProductCardCheapestVariantId({ variants: [{ id: 'v1', price: 0 }] })).toBeNull();
  });
});

describe('getProductCardCompareAtPrice', () => {
  it('prefers the resolved campaign compare-at over static prices', () => {
    expect(
      getProductCardCompareAtPrice(
        { compareAtPrice: 300, variants: [{ price: 100, compareAtPrice: 200 }] },
        150,
      ),
    ).toBe(150);
  });

  it('falls back to the cheapest variant compareAtPrice when no campaign value is given', () => {
    expect(
      getProductCardCompareAtPrice({
        compareAtPrice: 300,
        variants: [
          { id: 'v1', price: 100, compareAtPrice: 200 },
          { id: 'v2', price: 50, compareAtPrice: 90 },
        ],
      }),
    ).toBe(90);
  });

  it('falls back to the product-level compareAtPrice when no variants have one', () => {
    expect(
      getProductCardCompareAtPrice({
        compareAtPrice: 300,
        variants: [{ price: 100, compareAtPrice: null }],
      }),
    ).toBe(300);
  });
});

describe('ProductCard', () => {
  it('stretches to full width in default (non-compact) mode', () => {
    const { container } = render(
      <ProductCard product={buildProduct({ name: 'fluid card', basePrice: 100 })} />,
    );

    const link = screen.getByRole('link', { name: 'ดู fluid card' });
    expect(link.className).toContain('w-full');
    expect(link.className).toContain('min-w-0');
    expect(link.className).not.toContain('shrink-0');

    const card = container.querySelector('a > div');
    expect(card?.className).toContain('w-full');
    expect(card?.className).not.toContain('w-[168px]');
    expect(card?.className).not.toContain('md:w-sop-224px');
  });

  it('keeps fixed width in compact mode', () => {
    const { container } = render(
      <ProductCard product={buildProduct({ name: 'compact card', basePrice: 100 })} compact />,
    );

    const link = screen.getByRole('link', { name: 'ดู compact card' });
    expect(link.className).toContain('shrink-0');

    const card = container.querySelector('a > div');
    expect(card?.className).toContain('w-[136px]');
  });

  it('shows campaign sale unit and honest compare-at when provided', () => {
    render(
      <ProductCard
        product={buildProduct({
          name: 'sale item',
          basePrice: 279,
          variants: [{ id: 'v1', price: 279, compareAtPrice: null }],
        })}
        campaignSalePrice={223.2}
        campaignCompareAt={279}
        compact
      />,
    );

    expect(screen.getByText('฿223.20')).toBeInTheDocument();
    expect(screen.getByText('฿279.00')).toBeInTheDocument();
  });

  it('shows the lowest variant price instead of the out-of-area message', () => {
    render(
      <ProductCard
        product={buildProduct({
          name: 'test',
          basePrice: 0,
          variants: [
            { id: 'v1', price: 299, compareAtPrice: null },
            { id: 'v2', price: 199, compareAtPrice: null },
          ],
        })}
        compact
      />,
    );

    expect(screen.getByText('฿199.00')).toBeInTheDocument();
    expect(screen.queryByText('ไม่มีสินค้าในพื้นที่ของคุณ')).not.toBeInTheDocument();
  });

  it('shows the out-of-area message when no sellable price exists', () => {
    render(
      <ProductCard
        product={buildProduct({
          basePrice: 0,
          variants: [{ id: 'v1', price: 0, compareAtPrice: null }],
        })}
        compact
      />,
    );

    expect(screen.getByText('ไม่มีสินค้าในพื้นที่ของคุณ')).toBeInTheDocument();
  });

  it('shows ไม่มีรูปภาพ when thumbnailUrl is set but the image fails to load', () => {
    render(
      <ProductCard
        product={buildProduct({
          name: 'broken thumb',
          basePrice: 100,
          thumbnailUrl: 'https://images.unsplash.com/photo-dead?w=600',
        })}
      />,
    );

    const img = screen.getByRole('img', { name: 'broken thumb' });
    fireEvent.error(img);
    expect(screen.getByText('ไม่มีรูปภาพ')).toBeInTheDocument();
  });
});
