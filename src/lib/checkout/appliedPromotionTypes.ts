import type { PlatformPromotionSelection } from '@/lib/checkout/platformPromotionUtils';
import type { StorePromotionSelection } from '@/lib/checkout/storePromotionUtils';

export type AppliedPlatformPromotion = NonNullable<PlatformPromotionSelection>;
export type AppliedStorePromotion = NonNullable<StorePromotionSelection>;

export function flattenStorePromotionCodes(
  storePromotionsByStoreId: Record<string, AppliedStorePromotion[]>,
): string[] {
  return Object.values(storePromotionsByStoreId).flatMap((promotions) =>
    promotions.map((promotion) => promotion.code),
  );
}

export function hasStoreLanePromotions(
  storePromotionsByStoreId: Record<
    string,
    StorePromotionSelection | StorePromotionSelection[] | null | undefined
  >,
  storeId: string,
): boolean {
  const lane = storePromotionsByStoreId[storeId];
  if (Array.isArray(lane)) {
    return lane.some((promotion) => promotion != null && Boolean(promotion.code));
  }
  return Boolean(lane && typeof lane === 'object' && 'code' in lane && lane.code);
}

export function normalizeStorePromotionsByStoreId(
  storePromotionsByStoreId: Record<
    string,
    AppliedStorePromotion[] | AppliedStorePromotion | null | undefined
  >,
): Record<string, AppliedStorePromotion[]> {
  const normalized: Record<string, AppliedStorePromotion[]> = {};
  for (const [storeId, lane] of Object.entries(storePromotionsByStoreId)) {
    if (Array.isArray(lane)) {
      normalized[storeId] = lane;
    } else if (lane && typeof lane === 'object' && 'code' in lane) {
      normalized[storeId] = [lane as AppliedStorePromotion];
    }
  }
  return normalized;
}
