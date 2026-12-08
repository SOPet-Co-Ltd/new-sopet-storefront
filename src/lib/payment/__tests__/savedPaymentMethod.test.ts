import { describe, expect, it } from 'vitest';
import {
  applyExclusiveDefaultPaymentMethod,
  isBeamSavedPaymentMethod,
} from '@/lib/payment/savedPaymentMethod';

describe('applyExclusiveDefaultPaymentMethod', () => {
  // ACC-SAVECARD-19 / iss-0067: ต้องมีบัตรหลักแค่ใบเดียวตลอด
  it('clears the previous default in the same update as the new one', () => {
    const methods = [
      { id: 'pm-old', isDefault: true, lastFour: '1111' },
      { id: 'pm-new', isDefault: false, lastFour: '2222' },
      { id: 'pm-other', isDefault: false, lastFour: '3333' },
      { id: 'pm-fourth', isDefault: false, lastFour: '4444' },
    ];

    const next = applyExclusiveDefaultPaymentMethod(methods, 'pm-new');

    expect(next.filter((method) => method.isDefault).map((method) => method.id)).toEqual([
      'pm-new',
    ]);
    expect(next.find((method) => method.id === 'pm-old')?.isDefault).toBe(false);
  });
});

describe('isBeamSavedPaymentMethod', () => {
  it('accepts Beam-vaulted cards', () => {
    expect(isBeamSavedPaymentMethod({ psp: 'beam' })).toBe(true);
  });

  it('rejects non-Beam cards', () => {
    expect(isBeamSavedPaymentMethod({ psp: 'omise' })).toBe(false);
    expect(isBeamSavedPaymentMethod({})).toBe(false);
  });
});
