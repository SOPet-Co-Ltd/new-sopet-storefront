import { describe, expect, it } from 'vitest';
import {
  mergePreviewIntoPlatformPromotions,
  mergePreviewIntoStorePromotions,
} from '@/lib/checkout/mergeStackPreview';
import type {
  AppliedPlatformPromotion,
  AppliedStorePromotion,
} from '@/lib/checkout/appliedPromotionTypes';

const platformPromo = (
  discountAmount: number,
  freeUnits?: number | null,
): AppliedPlatformPromotion => ({
  code: 'SAVE10',
  name: 'Save 10',
  discountAmount,
  freeUnits,
});

const storePromo = (discountAmount: number): AppliedStorePromotion => ({
  code: 'STORE10',
  name: 'Store 10',
  discountAmount,
});

describe('mergeStackPreview', () => {
  it('keeps the same promotion rows when preview amounts are unchanged', () => {
    const promotions = [platformPromo(50, 0)];
    const storePromotions = { 'store-1': [storePromo(20)] };

    expect(
      mergePreviewIntoPlatformPromotions(promotions, [
        { code: 'save10', discountAmount: 50, freeUnits: 0 },
      ]),
    ).toBe(promotions);
    expect(
      mergePreviewIntoStorePromotions(storePromotions, [
        { code: 'STORE10', discountAmount: 20, freeUnits: 0 },
      ]),
    ).toBe(storePromotions);
  });

  it('updates only the rows whose preview discount changed', () => {
    const unchanged = platformPromo(10, 1);
    const changed = platformPromo(0, 0);
    const promotions = [unchanged, { ...changed, code: 'FIX50', name: 'Fix 50' }];

    const next = mergePreviewIntoPlatformPromotions(promotions, [
      { code: 'SAVE10', discountAmount: 10, freeUnits: 1 },
      { code: 'FIX50', discountAmount: 50, freeUnits: 0 },
    ]);

    expect(next).not.toBe(promotions);
    expect(next[0]).toBe(unchanged);
    expect(next[1]).toMatchObject({ code: 'FIX50', discountAmount: 50, freeUnits: 0 });
  });

  it('drops merchandise promos absent from a successful stack preview', () => {
    const promotions = [
      platformPromo(150, 0),
      { ...platformPromo(0), code: 'KEPT', discountAmount: 20 },
    ];

    const next = mergePreviewIntoPlatformPromotions(promotions, [
      { code: 'KEPT', discountAmount: 20, freeUnits: 0 },
    ]);

    expect(next).not.toBe(promotions);
    expect(next).toHaveLength(1);
    expect(next[0]).toMatchObject({ code: 'KEPT', discountAmount: 20 });
  });
});
