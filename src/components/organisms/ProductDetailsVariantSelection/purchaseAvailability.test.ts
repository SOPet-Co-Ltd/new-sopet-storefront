import { describe, expect, it } from 'vitest';
import { cartActionLabel, priceUnavailableLabel } from './purchaseAvailability';

// iss-0079 — price 0 must not be labeled as a region restriction.
describe('cartActionLabel', () => {
  it('uses a Thai unavailable state for a zero price and keeps the region label for a real block', () => {
    expect(cartActionLabel({ regionRestricted: false, zeroPrice: true, outOfStock: false })).toBe(
      'ไม่พร้อมจำหน่าย',
    );
    expect(
      cartActionLabel({ regionRestricted: false, zeroPrice: true, outOfStock: false }),
    ).not.toBe('NOT AVAILABLE IN YOUR REGION');

    expect(cartActionLabel({ regionRestricted: true, zeroPrice: false, outOfStock: false })).toBe(
      'NOT AVAILABLE IN YOUR REGION',
    );
  });

  it('still says out of stock or add to cart for a positive price', () => {
    expect(cartActionLabel({ regionRestricted: false, zeroPrice: false, outOfStock: true })).toBe(
      'สินค้าหมด',
    );
    expect(cartActionLabel({ regionRestricted: false, zeroPrice: false, outOfStock: false })).toBe(
      'เพิ่มใส่ตะกร้า',
    );
  });

  it('does not describe a zero price as a region restriction in the price area', () => {
    expect(priceUnavailableLabel({ regionRestricted: false, zeroPrice: true })).toBe(
      'ไม่พร้อมจำหน่าย',
    );
    expect(priceUnavailableLabel({ regionRestricted: true, zeroPrice: false })).toBe(
      'NOT AVAILABLE IN YOUR REGION',
    );
    expect(priceUnavailableLabel({ regionRestricted: false, zeroPrice: false })).toBeNull();
  });
});
