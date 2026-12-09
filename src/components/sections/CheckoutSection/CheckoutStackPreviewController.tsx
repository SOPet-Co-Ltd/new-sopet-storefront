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
  const platformCodesKey = platformPromotionCodes.join(',');
  const storeCodesKey = storePromotionCodes.join(',');
  const hasPromotionCodes = platformPromotionCodes.length > 0 || storePromotionCodes.length > 0;

  useEffect(() => {
    if (skipRefresh) {
      return;
    }
    if (!hasPromotionCodes) {
      setStackedPromotionDiscountTotal(null);
      return;
    }
    void refreshStackPreview(guestContactPhone);
  }, [
    cartKey,
    guestContactPhone,
    hasPromotionCodes,
    platformCodesKey,
    refreshStackPreview,
    setStackedPromotionDiscountTotal,
    shippingKey,
    skipRefresh,
    storeCodesKey,
    subtotal,
  ]);

  return null;
}
