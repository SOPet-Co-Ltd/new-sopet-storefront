import { describe, expect, it } from 'vitest';
import {
  buildPromotionKindLookup,
  initialSelectedPromotionCodes,
  isPromotionCheckboxDisabledByKind,
  isPromotionCodeSelected,
  promotionKindLimitMessage,
  togglePromotionCodeInSet,
  trySelectPromotionCodeInSet,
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

  it('disables another product checkbox when one product is selected', () => {
    const lookup = buildPromotionKindLookup([
      { code: 'P1', type: 'percentage' },
      { code: 'P2', type: 'fixed_amount' },
      { code: 'S1', type: 'free_shipping' },
    ]);
    const selected = initialSelectedPromotionCodes([{ code: 'P1' }]);

    expect(
      isPromotionCheckboxDisabledByKind({
        selectedCodes: selected,
        promotionCode: 'P2',
        promotionType: 'fixed_amount',
        promotionsByCode: lookup,
      }),
    ).toBe(true);

    expect(
      isPromotionCheckboxDisabledByKind({
        selectedCodes: selected,
        promotionCode: 'S1',
        promotionType: 'free_shipping',
        promotionsByCode: lookup,
      }),
    ).toBe(false);

    expect(
      isPromotionCheckboxDisabledByKind({
        selectedCodes: selected,
        promotionCode: 'P1',
        promotionType: 'percentage',
        promotionsByCode: lookup,
      }),
    ).toBe(false);
  });

  it('trySelectPromotionCodeInSet returns null when the kind slot is full', () => {
    const lookup = buildPromotionKindLookup([
      { code: 'P1', type: 'percentage' },
      { code: 'P2', type: 'fixed_amount' },
    ]);
    const selected = initialSelectedPromotionCodes([{ code: 'P1' }]);

    expect(trySelectPromotionCodeInSet(selected, 'P2', 'fixed_amount', lookup)).toBeNull();
    expect(promotionKindLimitMessage('fixed_amount')).toContain('สินค้า');
  });
});
