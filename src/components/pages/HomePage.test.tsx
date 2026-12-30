import { render, screen, waitFor, within } from '@testing-library/react';
import { graphql, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import HomePage from '@/components/pages/HomePage';
import { createApolloTestWrapper } from '@/test/createApolloTestWrapper';
import type { AuthContextValue } from '@/lib/providers/AuthProvider';
import { server } from '@/test/mocks/server';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
}));

vi.mock('next/image', () => ({
  default: ({ src, alt, ...props }: { src: string; alt: string; [key: string]: unknown }) => (
    <img src={src} alt={alt} {...props} />
  ),
}));

vi.mock('@/lib/hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

import { useAuth } from '@/lib/hooks/useAuth';

const mockedUseAuth = vi.mocked(useAuth);

const SAMPLE_CATEGORIES = [
  {
    __typename: 'CategoryType' as const,
    id: 'cat-1',
    name: 'อาหารสุนัข',
    slug: 'dog-food',
    imageUrl: 'https://example.com/dog-food-category.jpg',
  },
  {
    __typename: 'CategoryType' as const,
    id: 'cat-2',
    name: 'อาหารแมว',
    slug: 'cat-food',
    imageUrl: 'https://example.com/cat-food-category.jpg',
  },
];

const SAMPLE_PRODUCT = {
  __typename: 'ProductType' as const,
  id: 'prod-1',
  name: 'Premium Dog Food 5kg',
  slug: 'premium-dog-food-5kg',
  storeId: 'store-1',
  basePrice: 890,
  compareAtPrice: null,
  thumbnailUrl: 'https://example.com/dog-food.jpg',
  averageRating: 4.5,
  reviewCount: 12,
  soldCount: 48,
  variants: null,
  store: {
    __typename: 'StoreType' as const,
    id: 'store-1',
    name: 'SOPet Pet Shop',
    slug: 'sopet-pet-shop',
  },
};

const SAMPLE_BANNER = {
  __typename: 'PlatformBannerType' as const,
  id: 'banner-1',
  title: 'โปรโมชั่น',
  imageUrl: 'https://example.com/banner.jpg',
  linkUrl: '/products',
  sortOrder: 1,
  isActive: true,
  startsAt: null,
  endsAt: null,
};

const SAMPLE_SPONSOR = {
  __typename: 'PlatformSponsorType' as const,
  id: 'sponsor-1',
  name: 'Brand A',
  imageUrl: 'https://example.com/sponsor.jpg',
  linkUrl: 'https://example.com',
  sortOrder: 1,
  isActive: true,
  startsAt: null,
  endsAt: null,
};

const SAMPLE_RECENT_PRODUCT = {
  ...SAMPLE_PRODUCT,
  id: 'prod-recent-1',
  name: 'Pet Shampoo 500ml',
  slug: 'pet-shampoo-500ml',
  basePrice: 250,
  thumbnailUrl: 'https://example.com/shampoo.jpg',
};

const SAMPLE_RECENT_PRODUCT_2 = {
  ...SAMPLE_PRODUCT,
  id: 'prod-recent-2',
  name: 'Chew Toy Bone',
  slug: 'chew-toy-bone',
  basePrice: 199,
  thumbnailUrl: 'https://example.com/bone.jpg',
};

function createAuthValue(isAuthenticated: boolean): AuthContextValue {
  return {
    customer: isAuthenticated
      ? { id: 'cust-1', phone: '0812345678', email: null, fullName: 'ทดสอบ' }
      : null,
    isAuthenticated,
    isLoading: false,
    pendingDeletion: false,
    sendOtp: vi.fn(),
    verifyOtp: vi.fn(),
    changeCustomerPhone: vi.fn(),
    reactivateAccount: vi.fn(),
    logout: vi.fn(),
  };
}

function registerHomeHandlers(options?: {
  includeRecentPurchases?: boolean;
  latestPurchaseProducts?: (typeof SAMPLE_PRODUCT)[];
}) {
  server.use(
    graphql.query('PlatformBanners', () =>
      HttpResponse.json({ data: { platformBanners: [SAMPLE_BANNER] } }),
    ),
    graphql.query('ApprovedCategories', () =>
      HttpResponse.json({ data: { approvedCategories: SAMPLE_CATEGORIES } }),
    ),
    graphql.query('Products', () =>
      HttpResponse.json({
        data: {
          products: {
            items: [SAMPLE_PRODUCT],
            pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
          },
        },
      }),
    ),
    graphql.query('RecommendedProducts', () =>
      HttpResponse.json({ data: { recommendedProducts: [SAMPLE_PRODUCT] } }),
    ),
    graphql.query('PlatformSponsors', () =>
      HttpResponse.json({ data: { platformSponsors: [SAMPLE_SPONSOR] } }),
    ),
    graphql.query('LatestPurchaseProducts', () =>
      HttpResponse.json({
        data:
          options?.latestPurchaseProducts != null
            ? { latestPurchaseProducts: options.latestPurchaseProducts }
            : options?.includeRecentPurchases
              ? { latestPurchaseProducts: [SAMPLE_PRODUCT] }
              : { latestPurchaseProducts: [] },
      }),
    ),
  );
}

const ApolloTestWrapper = createApolloTestWrapper();

function renderHomePage(
  props: {
    initialRecommendedProducts?: (typeof SAMPLE_PRODUCT)[];
    initialCategories?: typeof SAMPLE_CATEGORIES;
  } = {},
) {
  return render(
    <ApolloTestWrapper>
      <HomePage
        initialCategories={props.initialCategories ?? SAMPLE_CATEGORIES}
        initialRecommendedProducts={props.initialRecommendedProducts ?? [SAMPLE_PRODUCT]}
      />
    </ApolloTestWrapper>,
  );
}

/** Below-fold sections are `next/dynamic`; under a busy runner they can miss the 1s default. */
const dynamicSection = { timeout: 10_000 };

describe('HomePage', () => {
  beforeEach(() => {
    mockedUseAuth.mockReturnValue(createAuthValue(false));
  });

  it('renders Thai section headings', async () => {
    registerHomeHandlers();

    renderHomePage();

    expect(
      await screen.findByRole('heading', { name: 'เลือกซื้อตามหมวดหมู่' }, dynamicSection),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'สินค้าแนะนำ' }, dynamicSection),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'สนับสนุนโดย' }, dynamicSection),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'คำถามที่พบบ่อย' }, dynamicSection),
    ).toBeInTheDocument();
  }, 30_000);

  it('links category cards to category PLP routes', async () => {
    registerHomeHandlers();

    renderHomePage();

    const categoryLink = await screen.findByRole('link', { name: 'ดูหมวดหมู่ อาหารสุนัข' });
    expect(categoryLink).toHaveAttribute('href', '/categories/dog-food');
  });

  it('links product cards to PDP routes', async () => {
    registerHomeHandlers();

    renderHomePage();

    const productLinks = await screen.findAllByRole('link', {
      name: 'ดู Premium Dog Food 5kg',
    });

    expect(productLinks.length).toBeGreaterThan(0);
    expect(productLinks[0]).toHaveAttribute(
      'href',
      `/product/${SAMPLE_PRODUCT.slug}-${SAMPLE_PRODUCT.store.slug}`,
    );
  });

  it('hides recent orders section for guest users', async () => {
    registerHomeHandlers({ includeRecentPurchases: true });
    mockedUseAuth.mockReturnValue(createAuthValue(false));

    renderHomePage();

    await screen.findByRole('heading', { name: 'สินค้าแนะนำ' }, dynamicSection);

    await waitFor(() => {
      expect(screen.queryByTestId('home-recent-orders')).not.toBeInTheDocument();
    });
    expect(screen.queryByRole('heading', { name: 'ซื้อล่าสุด' })).not.toBeInTheDocument();
  });

  it('shows recent orders section for authenticated users', async () => {
    registerHomeHandlers({ includeRecentPurchases: true });
    mockedUseAuth.mockReturnValue(createAuthValue(true));

    renderHomePage();

    const recentOrdersSection = await screen.findByTestId('home-recent-orders');
    expect(recentOrdersSection).toBeInTheDocument();
    expect(
      within(recentOrdersSection).getByRole('heading', { name: 'ซื้อล่าสุด' }),
    ).toBeInTheDocument();
    expect(within(recentOrdersSection).getByRole('link', { name: 'ดูทั้งหมด' })).toHaveAttribute(
      'href',
      '/user/orders',
    );
  });

  it('renders compact recent purchase cards with product links and thumbnails', async () => {
    registerHomeHandlers({
      latestPurchaseProducts: [SAMPLE_RECENT_PRODUCT, SAMPLE_RECENT_PRODUCT_2],
    });
    mockedUseAuth.mockReturnValue(createAuthValue(true));

    renderHomePage();

    const recentOrdersSection = await screen.findByTestId('home-recent-orders');
    expect(within(recentOrdersSection).getAllByText('Pet Shampoo 500ml')).toHaveLength(1);
    expect(within(recentOrdersSection).getAllByText('Chew Toy Bone')).toHaveLength(1);
    expect(within(recentOrdersSection).queryByText('ขายแล้ว')).not.toBeInTheDocument();
    expect(
      within(recentOrdersSection).getByRole('link', { name: 'ดู Pet Shampoo 500ml' }),
    ).toHaveAttribute('href', '/product/pet-shampoo-500ml-sopet-pet-shop');
    expect(
      within(recentOrdersSection).getByRole('img', { name: 'Pet Shampoo 500ml' }),
    ).toHaveAttribute('src', 'https://example.com/shampoo.jpg');
  });

  it('renders recommended view-all button', async () => {
    registerHomeHandlers();

    renderHomePage();

    await screen.findByRole('heading', { name: 'สินค้าแนะนำ' }, dynamicSection);
    expect(screen.getByRole('link', { name: /ดูสินค้าทั้งหมด/ })).toHaveAttribute(
      'href',
      '/recommend',
    );
  });

  it('orders main content sections per design', async () => {
    registerHomeHandlers({ includeRecentPurchases: true });
    mockedUseAuth.mockReturnValue(createAuthValue(true));

    renderHomePage();

    const headings = await screen.findAllByRole('heading');
    const mainContentHeadings = headings
      .map((heading) => heading.textContent)
      .filter((text) => ['สินค้าแนะนำ', 'เลือกซื้อตามหมวดหมู่', 'ซื้อล่าสุด'].includes(text ?? ''));

    expect(mainContentHeadings).toEqual(['ซื้อล่าสุด', 'เลือกซื้อตามหมวดหมู่', 'สินค้าแนะนำ']);
  });

  it('does not render coupon section or links', async () => {
    registerHomeHandlers();

    renderHomePage();

    await screen.findByRole('heading', { name: 'สินค้าแนะนำ' }, dynamicSection);

    expect(document.body.innerHTML).not.toContain('HomeCouponSection');
    expect(document.body.innerHTML).not.toContain('/coupons');
  });
});
