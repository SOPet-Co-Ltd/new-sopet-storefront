/** Shown only for a real region restriction, never because the sell price is 0. */
export const REGION_UNAVAILABLE_LABEL = 'NOT AVAILABLE IN YOUR REGION';

/** Accurate state for a variant whose catalog sell price is not positive. */
export const ZERO_PRICE_CART_LABEL = 'ไม่พร้อมจำหน่าย';

export type PurchaseAvailability = {
  regionRestricted: boolean;
  zeroPrice: boolean;
  outOfStock: boolean;
};

/**
 * iss-0079 — a 0 baht price is not a region block.
 * The English region label stays available when `regionRestricted` is true.
 */
export function cartActionLabel({
  regionRestricted,
  zeroPrice,
  outOfStock,
}: PurchaseAvailability): string {
  if (regionRestricted) return REGION_UNAVAILABLE_LABEL;
  if (zeroPrice) return ZERO_PRICE_CART_LABEL;
  if (outOfStock) return 'สินค้าหมด';
  return 'เพิ่มใส่ตะกร้า';
}

export function priceUnavailableLabel(state: {
  regionRestricted: boolean;
  zeroPrice: boolean;
}): string | null {
  if (state.regionRestricted) return REGION_UNAVAILABLE_LABEL;
  if (state.zeroPrice) return ZERO_PRICE_CART_LABEL;
  return null;
}
