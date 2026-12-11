import {
  isShippingPromotionType,
  type StorePromotionSelection,
} from '@/lib/checkout/storePromotionUtils';

export type CheckoutShippingSelection = {
  shippingOptionId: string;
  shippingFee?: number;
};

export type CheckoutTotalsInput = {
  subtotal: number;
  itemCount: number;
  storeIds: string[];
  shippingByStoreId: Record<string, CheckoutShippingSelection>;
  storePromotionsByStoreId: Record<string, StorePromotionSelection | StorePromotionSelection[]>;
  platformPromotionDiscount: number;
  /** Platform promo type — needed to stack shipping vs merchandise discounts. */
  platformPromotionType?: string | null;
  /** Catalog discountValue — recompute platform shipping promos when the fee arrives later. */
  platformPromotionDiscountValue?: number | null;
  /** Catalog maxDiscountAmount cap for platform shipping promos. */
  platformPromotionMaxDiscountAmount?: number | null;
  /** When set, server preview owns total promotion discount (multi-stack). */
  stackedPromotionDiscountTotal?: number | null;
};

export type CheckoutTotals = {
  subtotal: number;
  itemCount: number;
  storeDiscountTotal: number;
  /** Per-store allocated discount (capped for shipping promos). */
  storeDiscountByStoreId: Record<string, number>;
  platformPromotionDiscount: number;
  totalDiscount: number;
  shippingFeeTotal: number;
  finalPrice: number;
  savingsTotal: number;
  isShippingComplete: boolean;
};

/**
 * Resolve a store promo's discount against that store's current shipping fee.
 * Shipping promos are capped to the store fee; free_shipping uses the live fee.
 */
export function resolveStorePromoDiscount(
  promotion: StorePromotionSelection,
  storeFee: number,
): number {
  if (!promotion) return 0;

  const cappedStoreFee = Math.max(0, storeFee);
  const raw = Math.max(0, promotion.discountAmount ?? 0);

  if (isShippingPromotionType(promotion.type)) {
    let discountAmount = 0;

    if (promotion.type === 'free_shipping') {
      discountAmount = cappedStoreFee;
    } else if (promotion.type === 'fixed_shipping_discount') {
      const fixedValue = promotion.discountValue ?? raw;
      discountAmount = fixedValue;
    } else if (promotion.type === 'percentage_shipping_discount') {
      if (promotion.discountValue != null) {
        discountAmount = (cappedStoreFee * promotion.discountValue) / 100;
      } else {
        discountAmount = raw;
      }
    } else {
      discountAmount = raw;
    }

    if (promotion.maxDiscountAmount != null) {
      discountAmount = Math.min(discountAmount, promotion.maxDiscountAmount);
    }

    return Math.min(discountAmount, cappedStoreFee);
  }

  return raw;
}

/**
 * Allocate shipping-family discounts: platform first against the shared pool,
 * then each store's shipping promo capped to that store's fee (and remaining pool).
 */
export function allocateCheckoutDiscounts(params: {
  shippingFeeTotal: number;
  shippingFeeByStoreId: Record<string, number>;
  platformPromotionDiscount: number;
  platformPromotionType?: string | null;
  platformPromotionDiscountValue?: number | null;
  platformPromotionMaxDiscountAmount?: number | null;
  storePromotionsByStoreId: Record<string, StorePromotionSelection | StorePromotionSelection[]>;
}): {
  platformPromotionDiscount: number;
  storeDiscountTotal: number;
  storeDiscountByStoreId: Record<string, number>;
  totalDiscount: number;
} {
  let remainingShipping = Math.max(0, params.shippingFeeTotal);

  let platformPromotionDiscount = Math.max(0, params.platformPromotionDiscount);
  if (isShippingPromotionType(params.platformPromotionType)) {
    // Apply-time amount is often 0: auto-apply validates before shipping options load.
    // Recompute from the live fee the same way store shipping promos do.
    platformPromotionDiscount = resolveStorePromoDiscount(
      {
        code: '',
        name: '',
        discountAmount: platformPromotionDiscount,
        type: params.platformPromotionType,
        discountValue: params.platformPromotionDiscountValue,
        maxDiscountAmount: params.platformPromotionMaxDiscountAmount,
      },
      remainingShipping,
    );
    remainingShipping -= platformPromotionDiscount;
  }

  let storeDiscountTotal = 0;
  const storeDiscountByStoreId: Record<string, number> = {};

  for (const [storeId, lane] of Object.entries(params.storePromotionsByStoreId)) {
    const promotions = Array.isArray(lane) ? lane : lane ? [lane] : [];
    if (promotions.length === 0) continue;

    const storeFee = Math.max(0, params.shippingFeeByStoreId[storeId] ?? 0);
    let storeApplied = 0;

    for (const promotion of promotions) {
      if (!promotion) continue;
      if (isShippingPromotionType(promotion.type)) {
        const storeScoped = resolveStorePromoDiscount(promotion, storeFee);
        const applied = Math.min(storeScoped, remainingShipping);
        storeApplied += applied;
        remainingShipping -= applied;
      } else {
        storeApplied += Math.max(0, promotion.discountAmount ?? 0);
      }
    }

    if (storeApplied > 0) {
      storeDiscountByStoreId[storeId] = storeApplied;
      storeDiscountTotal += storeApplied;
    }
  }

  return {
    platformPromotionDiscount,
    storeDiscountTotal,
    storeDiscountByStoreId,
    totalDiscount: storeDiscountTotal + platformPromotionDiscount,
  };
}

function sumStorePromotionDiscounts(
  storePromotionsByStoreId: Record<string, StorePromotionSelection | StorePromotionSelection[]>,
): { storeDiscountTotal: number; storeDiscountByStoreId: Record<string, number> } {
  const storeDiscountByStoreId: Record<string, number> = {};
  let storeDiscountTotal = 0;
  for (const [storeId, lane] of Object.entries(storePromotionsByStoreId)) {
    const promotions = Array.isArray(lane) ? lane : lane ? [lane] : [];
    const storeSum = promotions.reduce(
      (sum, promotion) => sum + Math.max(0, promotion?.discountAmount ?? 0),
      0,
    );
    if (storeSum > 0) {
      storeDiscountByStoreId[storeId] = storeSum;
      storeDiscountTotal += storeSum;
    }
  }
  return { storeDiscountTotal, storeDiscountByStoreId };
}

export function calculateCheckoutTotals({
  subtotal,
  itemCount,
  storeIds,
  shippingByStoreId,
  storePromotionsByStoreId,
  platformPromotionDiscount,
  platformPromotionType,
  platformPromotionDiscountValue,
  platformPromotionMaxDiscountAmount,
  stackedPromotionDiscountTotal,
}: CheckoutTotalsInput): CheckoutTotals {
  const shippingFeeByStoreId: Record<string, number> = {};
  const shippingFeeTotal = storeIds.reduce((total, storeId) => {
    const fee = shippingByStoreId[storeId]?.shippingFee ?? 0;
    shippingFeeByStoreId[storeId] = fee;
    return total + fee;
  }, 0);

  const isShippingComplete = storeIds.every((storeId) =>
    Boolean(shippingByStoreId[storeId]?.shippingOptionId),
  );

  if (stackedPromotionDiscountTotal != null) {
    const totalDiscount = Math.max(0, stackedPromotionDiscountTotal);
    const { storeDiscountTotal, storeDiscountByStoreId } =
      sumStorePromotionDiscounts(storePromotionsByStoreId);
    const platformOnly = Math.max(0, totalDiscount - storeDiscountTotal);
    const finalPrice = Math.max(subtotal + shippingFeeTotal - totalDiscount, 0);
    return {
      subtotal,
      itemCount,
      storeDiscountTotal,
      storeDiscountByStoreId,
      platformPromotionDiscount: platformOnly,
      totalDiscount,
      shippingFeeTotal,
      finalPrice,
      savingsTotal: totalDiscount,
      isShippingComplete,
    };
  }

  const allocated = allocateCheckoutDiscounts({
    shippingFeeTotal,
    shippingFeeByStoreId,
    platformPromotionDiscount,
    platformPromotionType,
    platformPromotionDiscountValue,
    platformPromotionMaxDiscountAmount,
    storePromotionsByStoreId,
  });

  const finalPrice = Math.max(subtotal + shippingFeeTotal - allocated.totalDiscount, 0);

  return {
    subtotal,
    itemCount,
    storeDiscountTotal: allocated.storeDiscountTotal,
    storeDiscountByStoreId: allocated.storeDiscountByStoreId,
    platformPromotionDiscount: allocated.platformPromotionDiscount,
    totalDiscount: allocated.totalDiscount,
    shippingFeeTotal,
    finalPrice,
    savingsTotal: allocated.totalDiscount,
    isShippingComplete,
  };
}
