import { describe, expect, it } from 'vitest';
import {
  initialSelectedPromotionCodes,
  isPromotionCodeSelected,
  togglePromotionCodeInSet,
} from '@/lib/checkout/promotionModalSelection';

describe('promotionModalSelection', () => {
  it('toggles multiple codes independently', () => {
    let codes = initialSelectedPromotionCodes([{ code: 'A' }]);
    expect(isPromotionCodeSelected(codes, 'A')).toBe(true);

    codes = togglePromotionCodeInSet(codes, 'B');
    expect(isPromotionCodeSelected(codes, 'A')).toBe(true);
    expect(isPromotionCodeSelected(codes, 'B')).toBe(true);

    codes = togglePromotionCodeInSet(codes, 'A');
    expect(isPromotionCodeSelected(codes, 'A')).toBe(false);
    expect(isPromotionCodeSelected(codes, 'B')).toBe(true);
  });
});
