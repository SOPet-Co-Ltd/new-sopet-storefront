'use client';

import { useEffect } from 'react';
import { useCheckoutStackPreview } from '@/lib/hooks/useCheckoutStackPreview';
import { getCheckoutPromotionCodes, useCheckout } from '@/lib/providers/CheckoutProvider';
import { useCheckoutCartSelection } from '@/lib/hooks/useCheckoutCartSelection';

type CheckoutStackPreviewControllerProps = {
  guestContactPhone?: string | null;
};

export function CheckoutStackPreviewController({
  guestContactPhone,
}: CheckoutStackPreviewControllerProps) {
  const {
    platformPromotions,
    storePromotionsByStoreId,
    shippingByStoreId,
    setStackedPromotionDiscountTotal,
  } = useCheckout();
  const { selectedSubtotal: subtotal, selectedItems } = useCheckoutCartSelection();
  const { refreshStackPreview, skipRefresh } = useCheckoutStackPreview();

  const { platformPromotionCodes, storePromotionCodes } = getCheckoutPromotionCodes({
    platformPromotions,
    storePromotionsByStoreId,
  });

  const shippingKey = JSON.stringify(shippingByStoreId);
  const cartKey = selectedItems.map((item) => `${item.variantId}:${item.quantity}`).join(',');

  useEffect(() => {
    if (skipRefresh) {
      return;
    }
    if (platformPromotionCodes.length === 0 && storePromotionCodes.length === 0) {
      setStackedPromotionDiscountTotal(null);
      return;
    }
    void refreshStackPreview(guestContactPhone);
  }, [
    cartKey,
    guestContactPhone,
    platformPromotionCodes.join(','),
    refreshStackPreview,
    setStackedPromotionDiscountTotal,
    shippingKey,
    skipRefresh,
    storePromotionCodes.join(','),
    subtotal,
  ]);

  return null;
}
