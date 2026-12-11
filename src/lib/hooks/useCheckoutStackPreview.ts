'use client';

import { useCallback, useEffect, useRef } from 'react';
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
  STACK_PREVIEW_MAX_MIN_PURCHASE_RETRIES,
} from '@/lib/checkout/mergeStackPreview';
import { toPromotionEstimateCartLines } from '@/lib/checkout/storePromotionUtils';
import { useCheckoutCartSelection } from '@/lib/hooks/useCheckoutCartSelection';
import {
  extractPromotionErrorCode,
  typedCouponErrorMessage,
} from '@/lib/checkout/validateCheckoutPromotion';
import { extractPromotionCode, getErrorMessage } from '@/lib/errors/getErrorMessage';

function findStoreIdForPromotionCode(
  storePromotionsByStoreId: Record<
    string,
    { code: string }[] | { code: string } | null | undefined
  >,
  code: string,
): string | null {
  const normalized = code.toUpperCase();
  for (const [storeId, lane] of Object.entries(storePromotionsByStoreId)) {
    const promotions = Array.isArray(lane) ? lane : lane ? [lane] : [];
    if (promotions.some((promotion) => promotion.code.toUpperCase() === normalized)) {
      return storeId;
    }
  }
  return null;
}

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
    removePlatformPromotion,
    removeStorePromotion,
    isSubmitting,
  } = useCheckout();

  // Preview writes discount amounts back onto these rows. Reading them from a
  // ref keeps refreshStackPreview stable so that write cannot schedule another
  // previewStackedPromotions call.
  const latestRef = useRef({
    platformPromotions,
    storePromotionsByStoreId,
    shippingByStoreId,
    selectedSubtotal,
    selectedItems,
    setStackedPromotionDiscountTotal,
    setPlatformPromotions,
    setStorePromotions,
    removePlatformPromotion,
    removeStorePromotion,
  });
  useEffect(() => {
    latestRef.current = {
      platformPromotions,
      storePromotionsByStoreId,
      shippingByStoreId,
      selectedSubtotal,
      selectedItems,
      setStackedPromotionDiscountTotal,
      setPlatformPromotions,
      setStorePromotions,
      removePlatformPromotion,
      removeStorePromotion,
    };
  }, [
    platformPromotions,
    storePromotionsByStoreId,
    shippingByStoreId,
    selectedSubtotal,
    selectedItems,
    setStackedPromotionDiscountTotal,
    setPlatformPromotions,
    setStorePromotions,
    removePlatformPromotion,
    removeStorePromotion,
  ]);
  const requestSeq = useRef(0);

  const refreshStackPreview = useCallback(
    async (guestPhone?: string | null) => {
      const runPreview = async (retriesRemaining: number): Promise<void> => {
        const requestId = ++requestSeq.current;
        const snapshot = latestRef.current;
        const { platformPromotionCodes, storePromotionCodes } = getCheckoutPromotionCodes({
          platformPromotions: snapshot.platformPromotions,
          storePromotionsByStoreId: snapshot.storePromotionsByStoreId,
        });

        if (platformPromotionCodes.length === 0 && storePromotionCodes.length === 0) {
          snapshot.setStackedPromotionDiscountTotal(null);
          return;
        }

        const shippingFee = Object.values(snapshot.shippingByStoreId).reduce(
          (sum, selection) => sum + (selection.shippingFee ?? 0),
          0,
        );
        const storeShippingFees = Object.entries(snapshot.shippingByStoreId)
          .filter(([, selection]) => selection.shippingFee != null)
          .map(([storeId, selection]) => ({
            storeId,
            shippingFee: selection.shippingFee ?? 0,
          }));

        try {
          const result = await mutate({
            variables: {
              input: {
                subtotal: snapshot.selectedSubtotal,
                platformPromotionCodes:
                  platformPromotionCodes.length > 0 ? platformPromotionCodes : undefined,
                storePromotionCodes:
                  storePromotionCodes.length > 0 ? storePromotionCodes : undefined,
                lines: toPromotionEstimateCartLines(snapshot.selectedItems),
                shippingFee,
                storeShippingFees: storeShippingFees.length > 0 ? storeShippingFees : undefined,
                ...(guestPhone?.trim() ? { guestPhone: guestPhone.trim() } : {}),
              },
            },
          });

          if (requestId !== requestSeq.current) {
            return;
          }

          const preview = result.data?.previewStackedPromotions;
          if (!preview) {
            return;
          }

          const previewItems = preview.items.map((item) => ({
            code: item.code,
            discountAmount: item.discountAmount,
            freeUnits: item.freeUnits,
          }));

          const nextPlatform = mergePreviewIntoPlatformPromotions(
            snapshot.platformPromotions,
            previewItems,
          );
          const nextStore = mergePreviewIntoStorePromotions(
            snapshot.storePromotionsByStoreId,
            previewItems,
          );
          if (nextPlatform !== snapshot.platformPromotions) {
            snapshot.setPlatformPromotions(nextPlatform);
          }
          if (nextStore !== snapshot.storePromotionsByStoreId) {
            snapshot.setStorePromotions(nextStore);
          }
          snapshot.setStackedPromotionDiscountTotal(preview.discountAmount);
        } catch (error) {
          if (requestId !== requestSeq.current) {
            return;
          }
          snapshot.setStackedPromotionDiscountTotal(null);

          const errorCode = extractPromotionErrorCode(error);
          const failingCode = extractPromotionCode(error);
          if (errorCode === 'PROMOTION_MIN_PURCHASE' && failingCode && retriesRemaining > 0) {
            const normalizedFailing = failingCode.trim().toUpperCase();
            let removed = false;
            const onPlatform = snapshot.platformPromotions.some(
              (promotion) => promotion.code.toUpperCase() === normalizedFailing,
            );
            if (onPlatform) {
              snapshot.removePlatformPromotion(failingCode);
              latestRef.current = {
                ...latestRef.current,
                platformPromotions: latestRef.current.platformPromotions.filter(
                  (promotion) => promotion.code.toUpperCase() !== normalizedFailing,
                ),
              };
              removed = true;
            } else {
              const storeId = findStoreIdForPromotionCode(
                snapshot.storePromotionsByStoreId,
                failingCode,
              );
              if (storeId) {
                snapshot.removeStorePromotion(storeId, failingCode);
                const lane = latestRef.current.storePromotionsByStoreId[storeId];
                const list = Array.isArray(lane) ? lane : lane ? [lane] : [];
                latestRef.current = {
                  ...latestRef.current,
                  storePromotionsByStoreId: {
                    ...latestRef.current.storePromotionsByStoreId,
                    [storeId]: list.filter(
                      (promotion) => promotion.code.toUpperCase() !== normalizedFailing,
                    ),
                  },
                };
                removed = true;
              }
            }
            if (removed) {
              await runPreview(retriesRemaining - 1);
              return;
            }
          }

          const base = typedCouponErrorMessage(
            error,
            getErrorMessage(error, 'โค้ดส่วนลดไม่ถูกต้องหรือหมดอายุแล้ว'),
          );
          toast.error(failingCode ? `${failingCode}: ${base}` : base);
        }
      };

      await runPreview(STACK_PREVIEW_MAX_MIN_PURCHASE_RETRIES);
    },
    [mutate],
  );

  return {
    refreshStackPreview,
    previewLoading: loading,
    skipRefresh: isSubmitting,
  };
}
