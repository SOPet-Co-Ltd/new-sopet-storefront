import type { ActivePlatformPromotionsQuery } from '@/lib/graphql/generated/graphql';
import { formatCheckoutPrice } from '@/components/sections/CheckoutSection/checkoutOrderItemUtils';
import {
  platformItemMerchandiseBase,
  type StorePromotionLaneState,
} from '@/lib/checkout/promotionStackBasis';

export type PlatformPromotion = ActivePlatformPromotionsQuery['activePlatformPromotions'][number];

export type PlatformPromotionSelection = {
  code: string;
  name: string;
  discountAmount: number;
  /** Promotion type from catalog — used to stack shipping discounts vs fee. */
  type?: string | null;
  /** Catalog discountValue — recompute shipping promos when the fee changes. */
  discountValue?: number | null;
  /** Catalog maxDiscountAmount cap for shipping promos. */
  maxDiscountAmount?: number | null;
  /** Server validatePromotion.freeUnits only — Gate A (task-09). */
  freeUnits?: number | null;
  /** BxGy product P for Gate A free-unit line allocation (from conditions). */
  productId?: string | null;
} | null;

export type PlatformPromotionModalSelection = { type: 'promo'; code: string } | { type: 'none' };

/** Merchandise subtotal is below the coupon minimum. Missing or 0 means no minimum. */
export function isUnderMinPurchase(subtotal: number, minPurchaseAmount?: number | null): boolean {
  const minimum = Number(minPurchaseAmount);
  if (!Number.isFinite(minimum) || minimum <= 0) return false;

  const merchandise = Number(subtotal);
  if (!Number.isFinite(merchandise)) return true;
  return merchandise < minimum;
}

export function shouldClearAppliedPlatformPromotion(
  promotionCode: string | null | undefined,
  subtotal: number,
  promotions: Array<{ code: string; minPurchaseAmount?: number | null }>,
): boolean {
  if (!promotionCode) return false;

  const matched = promotions.find(
    (promotion) => promotion.code.toUpperCase() === promotionCode.toUpperCase(),
  );
  if (!matched) return false;
  return isUnderMinPurchase(subtotal, matched.minPurchaseAmount);
}

/** Merchandise subtotal for platform min checks after applied store item discounts (MS-031). */
export function platformMerchandiseSubtotalForMinPurchase(
  orderMerchandiseSubtotal: number,
  storePromotionsByStoreId: StorePromotionLaneState,
): number {
  return platformItemMerchandiseBase(orderMerchandiseSubtotal, storePromotionsByStoreId);
}

export function shouldClearAppliedPlatformPromotionWithStoreDiscounts(
  promotionCode: string | null | undefined,
  orderMerchandiseSubtotal: number,
  promotions: Array<{ code: string; minPurchaseAmount?: number | null }>,
  storePromotionsByStoreId: StorePromotionLaneState,
): boolean {
  const merchandiseBase = platformMerchandiseSubtotalForMinPurchase(
    orderMerchandiseSubtotal,
    storePromotionsByStoreId,
  );
  return shouldClearAppliedPlatformPromotion(promotionCode, merchandiseBase, promotions);
}

export function getInitialPlatformPromotionSelection(
  appliedPromotion: PlatformPromotionSelection,
): PlatformPromotionModalSelection {
  if (!appliedPromotion?.code) {
    return { type: 'none' };
  }

  return { type: 'promo', code: appliedPromotion.code };
}

export function formatPlatformPromotionAppliedDescription(discountAmount: number): string {
  if (discountAmount <= 0) {
    return 'ส่วนลดแพลตฟอร์ม';
  }

  return `ลดเพิ่ม ${formatCheckoutPrice(discountAmount)} ทั้งออเดอร์`;
}

export type PlatformPromotionSectionStage = 'active' | 'empty' | 'suggest';

export function getPlatformPromotionSectionStage(
  hasAppliedPromotion: boolean,
  availablePromotionCount: number,
): PlatformPromotionSectionStage {
  if (hasAppliedPromotion) return 'active';
  if (availablePromotionCount > 0) return 'suggest';
  return 'empty';
}

export function formatAvailablePromotionSuggestion(count: number): string {
  return `พบ ${count} ส่วนลดที่ใช้ได้`;
}
