import type {
  AppliedPlatformPromotion,
  AppliedStorePromotion,
} from '@/lib/checkout/appliedPromotionTypes';

export type StackPreviewItem = {
  code: string;
  discountAmount: number;
  freeUnits: number;
};

export function mergePreviewIntoPlatformPromotions(
  promotions: AppliedPlatformPromotion[],
  items: StackPreviewItem[],
): AppliedPlatformPromotion[] {
  const byCode = new Map(items.map((item) => [item.code.toUpperCase(), item]));
  return promotions.map((promotion) => {
    const preview = byCode.get(promotion.code.toUpperCase());
    if (!preview) {
      return promotion;
    }
    return {
      ...promotion,
      discountAmount: preview.discountAmount,
      freeUnits: preview.freeUnits,
    };
  });
}

export function mergePreviewIntoStorePromotions(
  storePromotionsByStoreId: Record<string, AppliedStorePromotion[]>,
  items: StackPreviewItem[],
): Record<string, AppliedStorePromotion[]> {
  const byCode = new Map(items.map((item) => [item.code.toUpperCase(), item]));
  const next: Record<string, AppliedStorePromotion[]> = {};
  for (const [storeId, promotions] of Object.entries(storePromotionsByStoreId)) {
    next[storeId] = promotions.map((promotion) => {
      const preview = byCode.get(promotion.code.toUpperCase());
      if (!preview) {
        return promotion;
      }
      return {
        ...promotion,
        discountAmount: preview.discountAmount,
        freeUnits: preview.freeUnits,
      };
    });
  }
  return next;
}
