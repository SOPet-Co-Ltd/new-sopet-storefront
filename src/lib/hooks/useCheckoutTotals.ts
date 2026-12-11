'use client';

import { useMemo } from 'react';
import { calculateCheckoutTotals } from '@/lib/checkout/checkoutTotalsUtils';
import { useCheckoutCartSelection } from '@/lib/hooks/useCheckoutCartSelection';
import { useCheckout } from '@/lib/providers/CheckoutProvider';

export function useCheckoutTotals() {
  const { selectedItemCount, selectedSubtotal, selectedItemsByStore } = useCheckoutCartSelection();
  const {
    shippingByStoreId,
    platformPromotions,
    storePromotionsByStoreId,
    stackedPromotionDiscountTotal,
  } = useCheckout();

  const storeIds = useMemo(
    () => selectedItemsByStore.map((group) => group.storeId),
    [selectedItemsByStore],
  );

  const platformPromotionDiscount = useMemo(
    () =>
      platformPromotions.reduce(
        (sum, promotion) => sum + Math.max(0, promotion.discountAmount ?? 0),
        0,
      ),
    [platformPromotions],
  );

  return useMemo(
    () =>
      calculateCheckoutTotals({
        subtotal: selectedSubtotal,
        itemCount: selectedItemCount,
        storeIds,
        shippingByStoreId,
        storePromotionsByStoreId,
        platformPromotionDiscount,
        platformPromotionType: platformPromotions[0]?.type ?? null,
        platformPromotionDiscountValue: platformPromotions[0]?.discountValue ?? null,
        platformPromotionMaxDiscountAmount: platformPromotions[0]?.maxDiscountAmount ?? null,
        stackedPromotionDiscountTotal,
      }),
    [
      selectedSubtotal,
      selectedItemCount,
      storeIds,
      shippingByStoreId,
      storePromotionsByStoreId,
      platformPromotionDiscount,
      platformPromotions,
      stackedPromotionDiscountTotal,
    ],
  );
}
