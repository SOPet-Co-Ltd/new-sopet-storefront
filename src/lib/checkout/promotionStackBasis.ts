import type { StorePromotionSelection } from '@/lib/checkout/storePromotionUtils';
import { isShippingPromotionType } from '@/lib/checkout/storePromotionUtils';

export type StorePromotionLaneState = Record<
  string,
  StorePromotionSelection | StorePromotionSelection[] | null | undefined
>;

type AppliedStorePromotionRow = NonNullable<StorePromotionSelection>;

function normalizeStoreLane(
  lane: StorePromotionSelection | StorePromotionSelection[] | null | undefined,
): AppliedStorePromotionRow[] {
  if (!lane) return [];
  const list = Array.isArray(lane) ? lane : [lane];
  return list.filter((promotion): promotion is AppliedStorePromotionRow => promotion != null);
}

/** Sum applied store merchandise (non-shipping) discounts — mirrors backend store item lane. */
export function sumAppliedStoreItemDiscounts(
  orderMerchandiseSubtotal: number,
  storePromotionsByStoreId: StorePromotionLaneState,
): number {
  let total = 0;
  for (const lane of Object.values(storePromotionsByStoreId)) {
    for (const promotion of normalizeStoreLane(lane)) {
      if (isShippingPromotionType(promotion.type)) continue;
      total += Math.max(0, promotion.discountAmount ?? 0);
    }
  }
  return Math.min(Math.max(0, total), Math.max(0, orderMerchandiseSubtotal));
}

/** Merchandise base for platform item promos after store item discounts (MS-031). */
export function platformItemMerchandiseBase(
  orderMerchandiseSubtotal: number,
  storePromotionsByStoreId: StorePromotionLaneState,
): number {
  const storeItemTotal = sumAppliedStoreItemDiscounts(
    orderMerchandiseSubtotal,
    storePromotionsByStoreId,
  );
  return Math.max(0, orderMerchandiseSubtotal - storeItemTotal);
}

/** Merchandise base for store item promos — full store subtotal before that store's item discount. */
export function storeItemMerchandiseBase(storeMerchandiseSubtotal: number): number {
  return Math.max(0, storeMerchandiseSubtotal);
}

/** Merchandise base for store shipping promos after that store's item discount. */
export function storeMerchandiseBaseAfterStoreItemDiscount(
  storeId: string,
  storeMerchandiseSubtotal: number,
  storePromotionsByStoreId: StorePromotionLaneState,
): number {
  let base = Math.max(0, storeMerchandiseSubtotal);
  for (const promotion of normalizeStoreLane(storePromotionsByStoreId[storeId])) {
    if (isShippingPromotionType(promotion.type)) continue;
    base = Math.max(0, base - Math.max(0, promotion.discountAmount ?? 0));
  }
  return base;
}

type PlatformPromotionAmount = {
  type?: string | null;
  discountAmount?: number | null;
};

/** Merchandise base for platform shipping promos after store item + platform item discounts. */
export function platformMerchandiseBaseAfterPlatformItemDiscount(
  orderMerchandiseSubtotal: number,
  storePromotionsByStoreId: StorePromotionLaneState,
  platformPromotions: PlatformPromotionAmount[],
): number {
  let base = platformItemMerchandiseBase(orderMerchandiseSubtotal, storePromotionsByStoreId);
  for (const promotion of platformPromotions) {
    if (isShippingPromotionType(promotion.type)) continue;
    base = Math.max(0, base - Math.max(0, promotion.discountAmount ?? 0));
  }
  return base;
}

/** Subtotal to pass to validatePromotion for a platform code given current applied store promos. */
export function validateSubtotalForPlatformPromotion(
  promotionType: string | null | undefined,
  orderMerchandiseSubtotal: number,
  storePromotionsByStoreId: StorePromotionLaneState,
  platformPromotions: PlatformPromotionAmount[],
): number {
  if (isShippingPromotionType(promotionType)) {
    return platformMerchandiseBaseAfterPlatformItemDiscount(
      orderMerchandiseSubtotal,
      storePromotionsByStoreId,
      platformPromotions.filter((p) => !isShippingPromotionType(p.type)),
    );
  }
  return platformItemMerchandiseBase(orderMerchandiseSubtotal, storePromotionsByStoreId);
}

/** Subtotal to pass to validatePromotion for a store code on a given store lane. */
export function validateSubtotalForStorePromotion(
  storeId: string,
  promotionType: string | null | undefined,
  storeMerchandiseSubtotal: number,
  storePromotionsByStoreId: StorePromotionLaneState,
): number {
  if (isShippingPromotionType(promotionType)) {
    return storeMerchandiseBaseAfterStoreItemDiscount(
      storeId,
      storeMerchandiseSubtotal,
      storePromotionsByStoreId,
    );
  }
  return storeItemMerchandiseBase(storeMerchandiseSubtotal);
}

/** Hypothetical platform base when auto-apply has store winner item discounts not yet applied. */
export function platformItemMerchandiseBaseAfterHypotheticalStoreItemDiscounts(
  orderMerchandiseSubtotal: number,
  hypotheticalStoreItemDiscountTotal: number,
): number {
  const storeItemTotal = Math.min(
    Math.max(0, hypotheticalStoreItemDiscountTotal),
    Math.max(0, orderMerchandiseSubtotal),
  );
  return Math.max(0, orderMerchandiseSubtotal - storeItemTotal);
}
