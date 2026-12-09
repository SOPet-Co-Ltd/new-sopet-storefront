import type {
  AppliedPlatformPromotion,
  AppliedStorePromotion,
} from '@/lib/checkout/appliedPromotionTypes';

export type StackPreviewItem = {
  code: string;
  discountAmount: number;
  freeUnits: number;
};

function previewMatchesPromotion(
  promotion: { discountAmount: number; freeUnits?: number | null },
  preview: StackPreviewItem,
): boolean {
  return (
    promotion.discountAmount === preview.discountAmount &&
    (promotion.freeUnits ?? 0) === preview.freeUnits
  );
}

function mergeLane<T extends { code: string; discountAmount: number; freeUnits?: number | null }>(
  promotions: T[],
  byCode: Map<string, StackPreviewItem>,
): { lane: T[]; changed: boolean } {
  let changed = false;
  const lane = promotions.map((promotion) => {
    const preview = byCode.get(promotion.code.toUpperCase());
    if (!preview || previewMatchesPromotion(promotion, preview)) {
      return promotion;
    }
    changed = true;
    return {
      ...promotion,
      discountAmount: preview.discountAmount,
      freeUnits: preview.freeUnits,
    };
  });
  return { lane, changed };
}

export function mergePreviewIntoPlatformPromotions(
  promotions: AppliedPlatformPromotion[],
  items: StackPreviewItem[],
): AppliedPlatformPromotion[] {
  const byCode = new Map(items.map((item) => [item.code.toUpperCase(), item]));
  const { lane, changed } = mergeLane(promotions, byCode);
  return changed ? lane : promotions;
}

export function mergePreviewIntoStorePromotions(
  storePromotionsByStoreId: Record<string, AppliedStorePromotion[]>,
  items: StackPreviewItem[],
): Record<string, AppliedStorePromotion[]> {
  const byCode = new Map(items.map((item) => [item.code.toUpperCase(), item]));
  let changed = false;
  const next: Record<string, AppliedStorePromotion[]> = {};
  for (const [storeId, promotions] of Object.entries(storePromotionsByStoreId)) {
    const merged = mergeLane(promotions, byCode);
    next[storeId] = merged.changed ? merged.lane : promotions;
    changed = changed || merged.changed;
  }
  return changed ? next : storePromotionsByStoreId;
}
