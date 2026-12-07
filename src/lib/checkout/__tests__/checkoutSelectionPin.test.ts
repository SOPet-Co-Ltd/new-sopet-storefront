import { afterEach, describe, expect, it } from 'vitest';
import type { CartItem } from '@/lib/cart/cartUtils';
import {
  clearCheckoutSelectionPin,
  holdCheckoutSelectionPinForLogin,
  projectCartToCheckoutPin,
  readCheckoutSelectionPin,
  releaseCheckoutSelectionPinOnLeave,
  setCheckoutSelectionPin,
} from '@/lib/checkout/checkoutSelectionPin';
import { sampleCartItem } from '@/test/mocks/fixtures/cart';

function line(overrides: {
  id: string;
  variantId: string;
  quantity: number;
  price: number;
}): CartItem {
  return {
    ...sampleCartItem,
    id: overrides.id,
    quantity: overrides.quantity,
    variantId: overrides.variantId,
    productVariant: {
      ...sampleCartItem.productVariant!,
      id: overrides.variantId,
      price: overrides.price,
    },
  };
}

describe('projectCartToCheckoutPin', () => {
  it('drops member-only lines and keeps the guest quantity when merge increased it', () => {
    const plan = projectCartToCheckoutPin(
      [
        line({ id: 'merged', variantId: 'var-guest', quantity: 4, price: 100 }),
        line({ id: 'member-only', variantId: 'var-member', quantity: 2, price: 250 }),
      ],
      [{ variantId: 'var-guest', quantity: 1 }],
    );

    expect(plan.items.map((item) => item.variantId)).toEqual(['var-guest']);
    expect(plan.items[0]?.quantity).toBe(1);
    expect(plan.items[0]?.id).toBe('merged');
    expect(plan.includeCartItemIds).toBe(false);
    expect(plan.adjustments).toEqual([{ itemId: 'merged', quantity: 3 }]);
  });

  it('keeps cart item ids when the merged line quantity is still the guest quantity', () => {
    const plan = projectCartToCheckoutPin(
      [
        line({ id: 'guest-now-member', variantId: 'var-guest', quantity: 1, price: 100 }),
        line({ id: 'member-only', variantId: 'var-member', quantity: 2, price: 250 }),
      ],
      [{ variantId: 'var-guest', quantity: 1 }],
    );

    expect(plan.items).toHaveLength(1);
    expect(plan.items[0]?.quantity).toBe(1);
    expect(plan.includeCartItemIds).toBe(true);
    expect(plan.adjustments).toEqual([]);
  });
});

describe('checkout selection pin storage', () => {
  afterEach(() => {
    clearCheckoutSelectionPin();
  });

  it('keeps the pin when checkout navigates into login', () => {
    setCheckoutSelectionPin([{ variantId: 'var-guest', quantity: 1 }]);
    holdCheckoutSelectionPinForLogin();

    releaseCheckoutSelectionPinOnLeave('/checkout');

    expect(readCheckoutSelectionPin()).toEqual([{ variantId: 'var-guest', quantity: 1 }]);
  });

  it('drops the pin when checkout is left for another page', () => {
    setCheckoutSelectionPin([{ variantId: 'var-guest', quantity: 1 }]);

    releaseCheckoutSelectionPinOnLeave('/cart');

    expect(readCheckoutSelectionPin()).toBeNull();
  });
});
