import type {
  AppliedPlatformPromotion,
  AppliedStorePromotion,
} from '@/lib/checkout/appliedPromotionTypes';
import { isShippingPromotionType } from '@/lib/checkout/storePromotionUtils';

const STACK_PREVIEW_MAX_MIN_PURCHASE_RETRIES = 5;

/** Drop merchandise promos the stack preview did not apply (0 discount); keep shipping + BxGy rows. */
export function filterInactiveStackedMerchandisePromotions<
  T extends {
    code: string;
    type?: string | null;
    discountAmount: number;
    freeUnits?: number | null;
  },
>(promotions: T[]): T[] {
  return promotions.filter((promotion) => {
    if ((promotion.freeUnits ?? 0) > 0) return true;
    if (isShippingPromotionType(promotion.type)) return true;
    return (promotion.discountAmount ?? 0) > 0;
  });
}

export { STACK_PREVIEW_MAX_MIN_PURCHASE_RETRIES };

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
    if (!preview) {
      if ((promotion.discountAmount ?? 0) !== 0 || (promotion.freeUnits ?? 0) !== 0) {
        changed = true;
        return { ...promotion, discountAmount: 0, freeUnits: 0 };
      }
      return promotion;
    }
    if (previewMatchesPromotion(promotion, preview)) {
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
  const merged = changed ? lane : promotions;
  const filtered = filterInactiveStackedMerchandisePromotions(merged);
  if (filtered.length === merged.length) {
    return merged;
  }
  return filtered;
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
    const lane = merged.changed ? merged.lane : promotions;
    const filtered = filterInactiveStackedMerchandisePromotions(lane);
    next[storeId] = filtered;
    changed = changed || merged.changed || filtered.length !== lane.length;
  }
  return changed ? next : storePromotionsByStoreId;
}
