import { describe, expect, it } from 'vitest';
import {
  platformItemMerchandiseBase,
  platformItemMerchandiseBaseAfterHypotheticalStoreItemDiscounts,
  sumAppliedStoreItemDiscounts,
  validateSubtotalForPlatformPromotion,
} from '@/lib/checkout/promotionStackBasis';
import { isUnderMinPurchase } from '@/lib/checkout/platformPromotionUtils';

describe('promotionStackBasis', () => {
  const storeItem200 = {
    'store-1': [
      {
        code: 'STORE200',
        name: 'Store',
        discountAmount: 200,
        type: 'fixed_amount',
      },
    ],
  };

  it('750 minus 200 store discount leaves 550 platform minimum base', () => {
    expect(platformItemMerchandiseBase(750, storeItem200)).toBe(550);
    expect(isUnderMinPurchase(550, 500)).toBe(false);
  });

  it('600 minus 200 store discount leaves 400 — under 500 minimum', () => {
    expect(platformItemMerchandiseBase(600, storeItem200)).toBe(400);
    expect(isUnderMinPurchase(400, 500)).toBe(true);
  });

  it('sums only merchandise store discounts, not shipping promos', () => {
    const lane = {
      'store-1': [
        {
          code: 'SHIP',
          name: 'Ship',
          discountAmount: 50,
          type: 'free_shipping',
        },
        {
          code: 'ITEM',
          name: 'Item',
          discountAmount: 200,
          type: 'fixed_amount',
        },
      ],
    };
    expect(sumAppliedStoreItemDiscounts(750, lane)).toBe(200);
    expect(platformItemMerchandiseBase(750, lane)).toBe(550);
  });

  it('validateSubtotalForPlatformPromotion uses post-store base for item codes', () => {
    expect(
      validateSubtotalForPlatformPromotion('fixed_amount', 750, storeItem200, [
        { type: 'fixed_amount', discountAmount: 150 },
      ]),
    ).toBe(550);
  });

  it('hypothetical store discount total for auto-apply sequencing', () => {
    expect(platformItemMerchandiseBaseAfterHypotheticalStoreItemDiscounts(750, 200)).toBe(550);
    expect(platformItemMerchandiseBaseAfterHypotheticalStoreItemDiscounts(600, 200)).toBe(400);
  });
});
