/**
 * MS-044 — order summary lists each stacked promotion.
 */
import { render, screen } from '@testing-library/react';
import { useEffect, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { CheckoutSummarySection } from '@/components/molecules/CheckoutSummarySection/CheckoutSummarySection';
import { CartProvider } from '@/lib/providers/CartProvider';
import { CheckoutProvider, useCheckout } from '@/lib/providers/CheckoutProvider';
import { createApolloTestWrapper } from '@/test/createApolloTestWrapper';
import { CATALOG_STORE_ID } from '@/test/mocks/fixtures/catalog';

vi.mock('@/lib/hooks/useAuth', () => ({
  useAuth: vi.fn(() => ({
    isAuthenticated: true,
    isLoading: false,
  })),
}));

vi.mock('@/lib/hooks/useCheckoutCartSelection', () => ({
  useCheckoutCartSelection: vi.fn(() => ({
    selectedItemCount: 2,
    selectedSubtotal: 1000,
    selectedItems: [],
    selectedItemsByStore: [
      {
        storeId: CATALOG_STORE_ID,
        storeName: 'ร้านทดสอบ',
        items: [],
      },
    ],
  })),
}));

function SeedStackedPromotions({ children }: { children: ReactNode }) {
  const { addPlatformPromotion, setShipping, setRequiredStoreIds } = useCheckout();

  useEffect(() => {
    setRequiredStoreIds([CATALOG_STORE_ID]);
    setShipping(CATALOG_STORE_ID, { shippingOptionId: 'ship-1', shippingFee: 50 });
    addPlatformPromotion({
      code: 'PCT10',
      name: 'ลด 10%',
      discountAmount: 100,
      type: 'percentage',
      discountValue: 10,
      maxDiscountAmount: null,
      freeUnits: null,
      productId: null,
    });
    addPlatformPromotion({
      code: 'FIX50',
      name: 'ลด 50',
      discountAmount: 50,
      type: 'fixed_amount',
      discountValue: 50,
      maxDiscountAmount: null,
      freeUnits: null,
      productId: null,
    });
  }, [addPlatformPromotion, setRequiredStoreIds, setShipping]);

  return <>{children}</>;
}

describe('CheckoutSummarySection — promotion stack (MS-044)', () => {
  const ApolloTestWrapper = createApolloTestWrapper();

  it('renders a discount row per applied platform promotion', async () => {
    render(
      <ApolloTestWrapper>
        <CartProvider>
          <CheckoutProvider>
            <SeedStackedPromotions>
              <CheckoutSummarySection
                onSubmit={() => undefined}
                isSubmitting={false}
                canSubmit={false}
              />
            </SeedStackedPromotions>
          </CheckoutProvider>
        </CartProvider>
      </ApolloTestWrapper>,
    );

    expect(await screen.findByTitle('ส่วนลดแพลตฟอร์ม · PCT10')).toBeInTheDocument();
    expect(screen.getByTitle('ส่วนลดแพลตฟอร์ม · FIX50')).toBeInTheDocument();
    expect(screen.getByText('- ฿100')).toBeInTheDocument();
    expect(screen.getByText('- ฿50')).toBeInTheDocument();
  });
});
