import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ProductDetailsVariantSelection from './ProductDetailsVariantSelection';
import type { ProductDetail } from '@/lib/hooks/useProduct';
import { CartProvider } from '@/lib/providers/CartProvider';
import { createApolloTestWrapper } from '@/test/createApolloTestWrapper';

const pushMock = vi.fn();
const scrollToProductDetailsMock = vi.fn();
const useIsMobileMock = vi.fn(() => false);
const useElementInViewMock = vi.fn(() => true);

const mockAddItem = vi.fn();
const showVariantRequiredToastMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock('@/hooks/useIsMobile', () => ({
  useIsMobile: () => useIsMobileMock(),
}));

vi.mock('@/hooks/useElementInView', () => ({
  useElementInView: () => useElementInViewMock(),
}));

vi.mock('@/lib/product/scrollToProductDetails', () => ({
  scrollToProductDetails: () => scrollToProductDetailsMock(),
}));

vi.mock('@/components/atoms/VariantRequiredToast/showVariantRequiredToast', () => ({
  VARIANT_REQUIRED_EVENT: 'sopet:variant-required',
  showVariantRequiredToast: () => showVariantRequiredToastMock(),
}));

vi.mock('@/lib/hooks/useActiveSaleCampaignItems', () => ({
  useActiveSaleCampaignItems: () => ({ items: [], loading: false, error: undefined }),
}));

vi.mock('@/lib/analytics', () => ({
  trackAddToCart: vi.fn(),
}));

vi.mock('@/lib/cart/flyToCart', () => ({
  flyToCart: vi.fn(),
  getProductFlyImageUrl: vi.fn(() => 'https://example.com/thumb.jpg'),
}));

vi.mock('@/lib/checkout/buyNowCheckout', () => ({
  buildBuyNowCheckoutPayload: vi.fn(),
  setBuyNowCheckout: vi.fn(),
}));

vi.mock('@/lib/providers/CartProvider', () => ({
  CartProvider: ({ children }: { children: React.ReactNode }) => children,
  useCart: () => ({
    addItem: mockAddItem,
  }),
}));

const SAMPLE_PRODUCT: ProductDetail = {
  id: 'prod-1',
  name: 'Bird Seed Mix Premium',
  slug: 'bird-seed',
  storeId: 'store-1',
  basePrice: 159,
  compareAtPrice: null,
  thumbnailUrl: 'https://example.com/thumb.jpg',
  averageRating: 0,
  reviewCount: 0,
  soldCount: 5,
  description: 'Test',
  status: 'published',
  category: 'bird-food',
  brandName: null,
  tags: [],
  warning: null,
  expiryDate: null,
  store: {
    id: 'store-1',
    name: 'Shop',
    slug: 'shop',
    logoUrl: null,
    bannerUrl: null,
    description: null,
  },
  images: [],
  variants: [
    {
      id: 'var-500',
      sku: 'BS-500',
      price: 89,
      compareAtPrice: null,
      stockQuantity: 10,
      optionsJson: JSON.stringify({ Size: '500g' }),
    },
    {
      id: 'var-1kg',
      sku: 'BS-1KG',
      price: 159,
      compareAtPrice: null,
      stockQuantity: 8,
      optionsJson: JSON.stringify({ Size: '1kg' }),
    },
  ],
};

function renderSelection(
  isMobile: boolean,
  selectedOptions: Record<string, string> = {},
  product: ProductDetail = SAMPLE_PRODUCT,
) {
  useIsMobileMock.mockReturnValue(isMobile);
  const onSelectedOptionsChange = vi.fn();
  const ApolloWrapper = createApolloTestWrapper();

  render(
    <ApolloWrapper>
      <CartProvider>
        <ProductDetailsVariantSelection
          product={product}
          selectedOptions={selectedOptions}
          onSelectedOptionsChange={onSelectedOptionsChange}
        />
      </CartProvider>
    </ApolloWrapper>,
  );

  return { onSelectedOptionsChange };
}

describe('ProductDetailsVariantSelection variant prompt', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useIsMobileMock.mockReturnValue(false);
    useElementInViewMock.mockReturnValue(true);
  });

  it('keeps purchase buttons enabled when no variant is selected', () => {
    renderSelection(false, {});

    const addButton = screen.getByRole('button', { name: /เพิ่ม Bird Seed Mix Premium ลงตะกร้า/ });
    const buyButton = screen.getByRole('button', { name: /ซื้อ Bird Seed Mix Premium เลย/ });

    expect(addButton).toBeEnabled();
    expect(buyButton).toBeEnabled();
  });

  it('scrolls to product details on desktop when variant is missing', async () => {
    const user = userEvent.setup();
    renderSelection(false, {});

    await user.click(screen.getByRole('button', { name: /ซื้อ Bird Seed Mix Premium เลย/ }));

    expect(scrollToProductDetailsMock).toHaveBeenCalled();
    expect(showVariantRequiredToastMock).toHaveBeenCalled();
    expect(screen.queryByTestId('product-variant-picker-sheet')).not.toBeInTheDocument();
    expect(screen.getAllByRole('radio').length).toBeGreaterThan(0);
    for (const option of screen.getAllByRole('radio')) {
      expect(option.closest('label')).toHaveAttribute('data-variant-missing', 'true');
    }
  });

  it('preselects the only option when the mobile sheet opens', async () => {
    const user = userEvent.setup();
    const product: ProductDetail = {
      ...SAMPLE_PRODUCT,
      variants: [SAMPLE_PRODUCT.variants[1]],
    };
    const { onSelectedOptionsChange } = renderSelection(true, {}, product);

    await user.click(screen.getByRole('button', { name: /ซื้อ Bird Seed Mix Premium เลย/ }));

    expect(onSelectedOptionsChange).toHaveBeenCalledWith({ Size: '1kg' });
    expect(screen.getByTestId('product-variant-picker-sheet')).toBeInTheDocument();
  });

  it('opens variant picker sheet on mobile when variant is missing', async () => {
    const user = userEvent.setup();
    renderSelection(true, {});

    await user.click(screen.getByRole('button', { name: /เพิ่ม Bird Seed Mix Premium ลงตะกร้า/ }));

    expect(scrollToProductDetailsMock).not.toHaveBeenCalled();
    expect(showVariantRequiredToastMock).not.toHaveBeenCalled();
    expect(screen.getByTestId('product-variant-picker-sheet')).toBeInTheDocument();
  });

  it('adds to cart directly on mobile when article is in view and variant is complete', async () => {
    const user = userEvent.setup();
    useElementInViewMock.mockReturnValue(true);
    renderSelection(true, { Size: '1kg' });

    await user.click(screen.getByRole('button', { name: /เพิ่ม Bird Seed Mix Premium ลงตะกร้า/ }));

    expect(screen.queryByTestId('product-variant-picker-sheet')).not.toBeInTheDocument();
    expect(mockAddItem).toHaveBeenCalledWith('var-1kg', 1);
  });

  // iss-0079 — selecting a 0 baht variant must not say the region is blocked.
  it('does not label a zero-price variant as unavailable in the region', () => {
    const product: ProductDetail = {
      ...SAMPLE_PRODUCT,
      variants: [
        {
          id: 'var-free',
          sku: 'BS-FREE',
          price: 0,
          compareAtPrice: null,
          stockQuantity: 10,
          optionsJson: JSON.stringify({ Size: '500g' }),
        },
        {
          id: 'var-1kg',
          sku: 'BS-1KG',
          price: 159,
          compareAtPrice: null,
          stockQuantity: 8,
          optionsJson: JSON.stringify({ Size: '1kg' }),
        },
      ],
    };

    renderSelection(false, { Size: '500g' }, product);

    const blockedButtons = screen.getAllByRole('button', { name: 'ไม่พร้อมจำหน่าย' });
    expect(blockedButtons.length).toBeGreaterThan(0);
    for (const button of blockedButtons) {
      expect(button).toBeDisabled();
    }
    expect(screen.getAllByText('ไม่พร้อมจำหน่าย').length).toBeGreaterThan(0);
    expect(screen.queryByText('NOT AVAILABLE IN YOUR REGION')).not.toBeInTheDocument();
    expect(screen.queryByText('Not available in your region')).not.toBeInTheDocument();
  });

  it('opens variant picker sheet on mobile when article is off-screen even if variant is complete', async () => {
    const user = userEvent.setup();
    useElementInViewMock.mockReturnValue(false);
    renderSelection(true, { Size: '1kg' });

    await user.click(screen.getByRole('button', { name: /ซื้อ Bird Seed Mix Premium เลย/ }));

    expect(screen.getByTestId('product-variant-picker-sheet')).toBeInTheDocument();
    expect(mockAddItem).not.toHaveBeenCalled();
    expect(pushMock).not.toHaveBeenCalled();
  });
});
