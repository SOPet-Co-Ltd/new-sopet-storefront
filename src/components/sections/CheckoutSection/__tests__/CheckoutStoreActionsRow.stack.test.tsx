/**
 * MS-021 — store lane shows one chip per stacked code.
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { CheckoutStoreActionsRow } from '@/components/sections/CheckoutSection/CheckoutStoreActionsRow';
import { CheckoutProvider, useCheckout } from '@/lib/providers/CheckoutProvider';
import { CATALOG_STORE_ID } from '@/test/mocks/fixtures/catalog';

vi.mock('@/lib/hooks/useShippingOptions', () => ({
  useShippingOptions: () => ({
    options: [{ id: 'ship-1', name: 'ส่งธรรมดา', price: 50 }],
    loading: false,
    error: null,
  }),
}));

vi.mock('@/lib/hooks/useCheckoutCartSelection', () => ({
  useCheckoutCartSelection: () => ({
    selectedItemsByStore: [{ storeId: CATALOG_STORE_ID, storeName: 'ร้านทดสอบ', items: [] }],
  }),
}));

function SeedStoreStack({ children }: { children: ReactNode }) {
  const { appendStorePromotion, setShipping, setRequiredStoreIds } = useCheckout();

  useEffect(() => {
    setRequiredStoreIds([CATALOG_STORE_ID]);
    setShipping(CATALOG_STORE_ID, { shippingOptionId: 'ship-1', shippingFee: 50 });
    appendStorePromotion(CATALOG_STORE_ID, {
      code: 'STORE10',
      name: 'ร้านลด 10',
      discountAmount: 10,
      type: 'fixed_amount',
      discountValue: 10,
      maxDiscountAmount: null,
      freeUnits: null,
      productId: null,
    });
    appendStorePromotion(CATALOG_STORE_ID, {
      code: 'STORE20',
      name: 'ร้านลด 20',
      discountAmount: 20,
      type: 'fixed_amount',
      discountValue: 20,
      maxDiscountAmount: null,
      freeUnits: null,
      productId: null,
    });
  }, [appendStorePromotion, setRequiredStoreIds, setShipping]);

  return <>{children}</>;
}

describe('CheckoutStoreActionsRow — promotion stack (MS-021)', () => {
  it('lists applied store promotions as removable chips', async () => {
    const user = userEvent.setup();

    render(
      <CheckoutProvider>
        <SeedStoreStack>
          <CheckoutStoreActionsRow
            storeId={CATALOG_STORE_ID}
            storeName="ร้านทดสอบ"
            storeSubtotal={500}
          />
        </SeedStoreStack>
      </CheckoutProvider>,
    );

    const list = await screen.findByTestId(`applied-store-promotions-${CATALOG_STORE_ID}`);
    expect(list).toBeInTheDocument();
    expect(screen.getAllByTestId('applied-store-promotion')).toHaveLength(2);
    expect(screen.getByText('ร้านลด 10')).toBeInTheDocument();
    expect(screen.getByText('ร้านลด 20')).toBeInTheDocument();

    await user.click(screen.getByTestId('remove-store-promotion-STORE10'));

    expect(screen.getAllByTestId('applied-store-promotion')).toHaveLength(1);
    expect(screen.queryByText('ร้านลด 10')).not.toBeInTheDocument();
  });
});
