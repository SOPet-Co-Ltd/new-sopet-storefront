import { useEffect } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CheckoutStackPreviewController } from '@/components/sections/CheckoutSection/CheckoutStackPreviewController';
import { CheckoutProvider, useCheckout } from '@/lib/providers/CheckoutProvider';

const { mutate } = vi.hoisted(() => ({
  mutate: vi.fn(async () => ({
    data: {
      previewStackedPromotions: {
        discountAmount: 50,
        items: [{ code: 'SAVE10', discountAmount: 50, freeUnits: 0 }],
      },
    },
  })),
}));

vi.mock('@apollo/client/react', () => ({
  useMutation: () => [mutate, { loading: false }],
}));

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

const selectedItems = [
  {
    variantId: 'var-1',
    quantity: 1,
    productVariant: {
      price: 500,
      product: { id: 'prod-1', storeId: 'store-1' },
    },
  },
];

vi.mock('@/lib/hooks/useCheckoutCartSelection', () => ({
  useCheckoutCartSelection: () => ({
    selectedSubtotal: 1000,
    selectedItems,
  }),
}));

function Harness() {
  const {
    addPlatformPromotion,
    removePlatformPromotion,
    setShipping,
    stackedPromotionDiscountTotal,
  } = useCheckout();

  useEffect(() => {
    addPlatformPromotion({
      code: 'SAVE10',
      name: 'Save 10',
      discountAmount: 0,
    });
  }, [addPlatformPromotion]);

  return (
    <>
      <span data-testid="stack-discount">{stackedPromotionDiscountTotal ?? 'none'}</span>
      <button
        type="button"
        onClick={() => setShipping('store-1', { shippingOptionId: 'opt-1', shippingFee: 40 })}
      >
        set-shipping
      </button>
      <button type="button" onClick={() => removePlatformPromotion('SAVE10')}>
        clear-promo
      </button>
      <CheckoutStackPreviewController guestContactPhone="0812345678" />
    </>
  );
}

describe('CheckoutStackPreviewController', () => {
  afterEach(() => {
    mutate.mockClear();
  });

  it('previews stacked promotions once and does not refetch after writing discounts back', async () => {
    render(
      <CheckoutProvider>
        <Harness />
      </CheckoutProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('stack-discount')).toHaveTextContent('50');
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 80));
    });

    expect(mutate).toHaveBeenCalledTimes(1);
  });

  it('previews again when shipping changes, then stops', async () => {
    const user = userEvent.setup();
    render(
      <CheckoutProvider>
        <Harness />
      </CheckoutProvider>,
    );

    await waitFor(() => {
      expect(mutate).toHaveBeenCalledTimes(1);
    });

    await user.click(screen.getByRole('button', { name: 'set-shipping' }));

    await waitFor(() => {
      expect(mutate).toHaveBeenCalledTimes(2);
    });

    expect(mutate.mock.calls[1]?.[0]).toMatchObject({
      variables: {
        input: {
          shippingFee: 40,
          storeShippingFees: [{ storeId: 'store-1', shippingFee: 40 }],
        },
      },
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 80));
    });

    expect(mutate).toHaveBeenCalledTimes(2);
  });
});
