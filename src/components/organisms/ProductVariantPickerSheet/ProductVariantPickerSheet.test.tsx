import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProductVariantPickerSheet } from './ProductVariantPickerSheet';
import type { ProductDetail } from '@/lib/hooks/useProduct';
import { createApolloTestWrapper } from '@/test/createApolloTestWrapper';

const showVariantRequiredToastMock = vi.fn();

vi.mock('@/components/atoms/VariantRequiredToast/showVariantRequiredToast', () => ({
  showVariantRequiredToast: () => showVariantRequiredToastMock(),
}));

vi.mock('@/lib/hooks/useActiveSaleCampaignItems', () => ({
  useActiveSaleCampaignItems: () => ({ items: [], loading: false, error: undefined }),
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
  images: [
    {
      id: 'img-1',
      imageUrl: 'https://example.com/thumb.jpg',
      isThumbnail: true,
      sortOrder: 0,
    },
  ],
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

function renderSheet(props: Partial<React.ComponentProps<typeof ProductVariantPickerSheet>> = {}) {
  const onClose = vi.fn();
  const onConfirmAddToCart = vi.fn().mockResolvedValue(undefined);
  const onConfirmBuyNow = vi.fn();
  const onOptionChange = vi.fn();
  const setProductQuantity = vi.fn();

  const ApolloWrapper = createApolloTestWrapper();
  const result = render(
    <ApolloWrapper>
      <ProductVariantPickerSheet
        open
        onClose={onClose}
        product={SAMPLE_PRODUCT}
        selectedOptions={{}}
        onOptionChange={onOptionChange}
        productQuantity={1}
        setProductQuantity={setProductQuantity}
        intent="add-to-cart"
        onConfirmAddToCart={onConfirmAddToCart}
        onConfirmBuyNow={onConfirmBuyNow}
        confirmLoading={false}
        {...props}
      />
    </ApolloWrapper>,
  );

  return { ...result, onClose, onConfirmAddToCart, onConfirmBuyNow, onOptionChange };
}

describe('ProductVariantPickerSheet', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders variant options and keeps confirm disabled until a variant is selected', () => {
    renderSheet();

    expect(screen.getByTestId('product-variant-picker-sheet')).toBeInTheDocument();
    expect(screen.getByTestId('variant-picker-confirm')).toBeDisabled();
    expect(screen.getByText('Size')).toBeInTheDocument();
  });

  it('enables confirm after selecting an in-stock variant and calls add-to-cart handler', async () => {
    const user = userEvent.setup();
    const onConfirmAddToCart = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    const ApolloWrapper = createApolloTestWrapper();
    render(
      <ApolloWrapper>
        <ProductVariantPickerSheet
          open
          onClose={onClose}
          product={SAMPLE_PRODUCT}
          selectedOptions={{ Size: '1kg' }}
          onOptionChange={vi.fn()}
          productQuantity={1}
          setProductQuantity={vi.fn()}
          intent="add-to-cart"
          onConfirmAddToCart={onConfirmAddToCart}
          onConfirmBuyNow={vi.fn()}
          confirmLoading={false}
        />
      </ApolloWrapper>,
    );

    const confirm = screen.getByTestId('variant-picker-confirm');
    expect(confirm).toBeEnabled();

    await user.click(confirm);

    expect(onConfirmAddToCart).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('keeps buy now enabled before a variant is chosen and prompts to select one', async () => {
    const user = userEvent.setup();
    const { onConfirmBuyNow } = renderSheet({ intent: 'buy-now' });

    const confirm = screen.getByTestId('variant-picker-confirm');
    expect(confirm).toBeEnabled();
    expect(confirm).toHaveTextContent('ซื้อเลย');

    await user.click(confirm);

    expect(onConfirmBuyNow).not.toHaveBeenCalled();
    expect(showVariantRequiredToastMock).toHaveBeenCalled();
    for (const option of screen.getAllByRole('radio')) {
      expect(option.closest('label')).toHaveAttribute('data-variant-missing', 'true');
    }
  });

  it('closes when overlay is clicked', async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet();

    await user.click(screen.getByTestId('product-variant-picker-overlay'));

    expect(onClose).toHaveBeenCalled();
  });
});
