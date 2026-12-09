'use client';

import { useCallback } from 'react';
import { useMutation } from '@apollo/client/react';
import { toast } from 'sonner';
import {
  PreviewStackedPromotionsDocument,
  type PreviewStackedPromotionsMutation,
  type PreviewStackedPromotionsMutationVariables,
} from '@/lib/graphql/generated/operations';
import { getCheckoutPromotionCodes, useCheckout } from '@/lib/providers/CheckoutProvider';
import {
  mergePreviewIntoPlatformPromotions,
  mergePreviewIntoStorePromotions,
} from '@/lib/checkout/mergeStackPreview';
import { toPromotionEstimateCartLines } from '@/lib/checkout/storePromotionUtils';
import { useCheckoutCartSelection } from '@/lib/hooks/useCheckoutCartSelection';
import { extractPromotionCode, getErrorMessage } from '@/lib/errors/getErrorMessage';

export function useCheckoutStackPreview() {
  const [mutate, { loading }] = useMutation<
    PreviewStackedPromotionsMutation,
    PreviewStackedPromotionsMutationVariables
  >(PreviewStackedPromotionsDocument);

  const { selectedSubtotal, selectedItems } = useCheckoutCartSelection();
  const {
    platformPromotions,
    storePromotionsByStoreId,
    shippingByStoreId,
    setStackedPromotionDiscountTotal,
    setPlatformPromotions,
    setStorePromotions,
    isSubmitting,
  } = useCheckout();

  const refreshStackPreview = useCallback(
    async (guestPhone?: string | null) => {
      const { platformPromotionCodes, storePromotionCodes } = getCheckoutPromotionCodes({
        platformPromotions,
        storePromotionsByStoreId,
      });

      if (platformPromotionCodes.length === 0 && storePromotionCodes.length === 0) {
        setStackedPromotionDiscountTotal(null);
        return;
      }

      const shippingFee = Object.values(shippingByStoreId).reduce(
        (sum, selection) => sum + (selection.shippingFee ?? 0),
        0,
      );
      const storeShippingFees = Object.entries(shippingByStoreId)
        .filter(([, selection]) => selection.shippingFee != null)
        .map(([storeId, selection]) => ({
          storeId,
          shippingFee: selection.shippingFee ?? 0,
        }));

      try {
        const result = await mutate({
          variables: {
            input: {
              subtotal: selectedSubtotal,
              platformPromotionCodes:
                platformPromotionCodes.length > 0 ? platformPromotionCodes : undefined,
              storePromotionCodes: storePromotionCodes.length > 0 ? storePromotionCodes : undefined,
              lines: toPromotionEstimateCartLines(selectedItems),
              shippingFee,
              storeShippingFees: storeShippingFees.length > 0 ? storeShippingFees : undefined,
              ...(guestPhone?.trim() ? { guestPhone: guestPhone.trim() } : {}),
            },
          },
        });

        const preview = result.data?.previewStackedPromotions;
        if (!preview) {
          return;
        }

        const previewItems = preview.items.map((item) => ({
          code: item.code,
          discountAmount: item.discountAmount,
          freeUnits: item.freeUnits,
        }));

        setStackedPromotionDiscountTotal(preview.discountAmount);
        setPlatformPromotions(mergePreviewIntoPlatformPromotions(platformPromotions, previewItems));
        setStorePromotions(mergePreviewIntoStorePromotions(storePromotionsByStoreId, previewItems));
      } catch (error) {
        const base = getErrorMessage(error, 'โค้ดส่วนลดไม่ถูกต้องหรือหมดอายุแล้ว');
        const promotionCode = extractPromotionCode(error);
        toast.error(promotionCode ? `${promotionCode}: ${base}` : base);
      }
    },
    [
      mutate,
      platformPromotions,
      selectedItems,
      selectedSubtotal,
      setPlatformPromotions,
      setStackedPromotionDiscountTotal,
      setStorePromotions,
      shippingByStoreId,
      storePromotionsByStoreId,
    ],
  );

  return {
    refreshStackPreview,
    previewLoading: loading,
    skipRefresh: isSubmitting,
  };
}
