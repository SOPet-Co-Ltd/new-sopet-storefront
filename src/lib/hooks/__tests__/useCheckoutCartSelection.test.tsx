import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  computeCartItemCount,
  computeCartSubtotal,
  groupCartItemsByStore,
} from '@/lib/cart/cartUtils';
import {
  clearBuyNowCheckout,
  setBuyNowCheckout,
  type BuyNowCheckoutPayload,
} from '@/lib/checkout/buyNowCheckout';
import { useCheckoutCartSelection } from '@/lib/hooks/useCheckoutCartSelection';
import { sampleCartItem } from '@/test/mocks/fixtures/cart';
import type { CartItem } from '@/lib/cart/cartUtils';

const buyNowPayload: BuyNowCheckoutPayload = {
  productId: 'prod-dog-food',
  variantId: 'var-dog-food',
  quantity: 1,
  price: 300,
  compareAtPrice: null,
  productName: 'Premium Dog Food 1kg',
  productSlug: 'premium-dog-food-1kg',
  thumbnailUrl: null,
  storeId: 'store-beam',
  storeName: 'Beam Test Store',
  storeSlug: 'beam-test-store',
  sku: 'DOG-1KG',
  stockQuantity: 10,
  optionsJson: null,
};

let searchParams = new URLSearchParams();

const mockCartState = {
  selectedItems: [sampleCartItem],
  selectedItemsByStore: groupCartItemsByStore([sampleCartItem]),
  selectedItemCount: computeCartItemCount([sampleCartItem]),
  selectedSubtotal: computeCartSubtotal([sampleCartItem]),
  loading: false,
  error: undefined as Error | undefined,
  refetch: vi.fn(async () => undefined),
  pruneDeselectedIds: vi.fn(),
};

const mockCheckoutState = {
  isSubmitting: false,
};

const mockAuthState = {
  isAuthenticated: false,
};

function cartItem(overrides: {
  id: string;
  variantId: string;
  quantity: number;
  price: number;
  productId?: string;
}): CartItem {
  const product = sampleCartItem.productVariant?.product;
  return {
    ...sampleCartItem,
    id: overrides.id,
    quantity: overrides.quantity,
    variantId: overrides.variantId,
    productVariant: {
      ...sampleCartItem.productVariant!,
      id: overrides.variantId,
      price: overrides.price,
      product: {
        ...product!,
        id: overrides.productId ?? product!.id,
      },
    },
  };
}

function selectCart(items: CartItem[]) {
  mockCartState.selectedItems = items;
  mockCartState.selectedItemsByStore = groupCartItemsByStore(items);
  mockCartState.selectedItemCount = computeCartItemCount(items);
  mockCartState.selectedSubtotal = computeCartSubtotal(items);
}

vi.mock('next/navigation', () => ({
  useSearchParams: () => searchParams,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/checkout',
}));

vi.mock('@/lib/providers/CartProvider', () => ({
  useCart: () => mockCartState,
}));

vi.mock('@/lib/providers/CheckoutProvider', () => ({
  useCheckout: () => mockCheckoutState,
}));

vi.mock('@/lib/hooks/useAuth', () => ({
  useAuth: () => mockAuthState,
}));

describe('useCheckoutCartSelection', () => {
  beforeEach(() => {
    searchParams = new URLSearchParams();
    clearBuyNowCheckout();
    mockCartState.selectedItems = [sampleCartItem];
    mockCartState.selectedItemsByStore = groupCartItemsByStore([sampleCartItem]);
    mockCartState.selectedItemCount = computeCartItemCount([sampleCartItem]);
    mockCartState.selectedSubtotal = computeCartSubtotal([sampleCartItem]);
    mockCartState.loading = false;
    mockCartState.error = undefined;
    mockCheckoutState.isSubmitting = false;
    mockAuthState.isAuthenticated = false;
    window.sessionStorage.clear();
  });

  it('keeps the pre-pay subtotal while submitting after the cart is emptied', () => {
    const { result, rerender } = renderHook(() => useCheckoutCartSelection());

    expect(result.current.selectedSubtotal).toBe(1780);
    expect(result.current.selectedItemCount).toBe(2);

    act(() => {
      mockCheckoutState.isSubmitting = true;
    });
    rerender();

    expect(result.current.selectedSubtotal).toBe(1780);
    expect(result.current.selectedItemCount).toBe(2);

    act(() => {
      mockCartState.selectedItems = [];
      mockCartState.selectedItemsByStore = [];
      mockCartState.selectedItemCount = 0;
      mockCartState.selectedSubtotal = 0;
    });
    rerender();

    expect(result.current.selectedSubtotal).toBe(1780);
    expect(result.current.selectedItemCount).toBe(2);
    expect(result.current.selectedItems).toHaveLength(1);
  });

  it('follows the live cart again after submit ends', () => {
    const { result, rerender } = renderHook(() => useCheckoutCartSelection());

    act(() => {
      mockCheckoutState.isSubmitting = true;
    });
    rerender();

    act(() => {
      mockCartState.selectedItems = [];
      mockCartState.selectedItemsByStore = [];
      mockCartState.selectedItemCount = 0;
      mockCartState.selectedSubtotal = 0;
    });
    rerender();

    expect(result.current.selectedSubtotal).toBe(1780);

    act(() => {
      mockCheckoutState.isSubmitting = false;
    });
    rerender();

    expect(result.current.selectedSubtotal).toBe(0);
    expect(result.current.selectedItemCount).toBe(0);
    expect(result.current.selectedItems).toHaveLength(0);
  });

  it('keeps buy-now lines when storage clears during submit', () => {
    searchParams = new URLSearchParams('mode=buy-now');
    setBuyNowCheckout(buyNowPayload);

    const { result, rerender } = renderHook(() => useCheckoutCartSelection());

    expect(result.current.isBuyNow).toBe(true);
    expect(result.current.selectedSubtotal).toBe(300);
    expect(result.current.selectedItemCount).toBe(1);

    act(() => {
      mockCheckoutState.isSubmitting = true;
    });
    rerender();

    act(() => {
      clearBuyNowCheckout();
    });
    rerender();

    expect(result.current.isBuyNow).toBe(true);
    expect(result.current.selectedSubtotal).toBe(300);
    expect(result.current.selectedItemCount).toBe(1);
    expect(result.current.selectedItems[0]?.id).toBe('buy-now:var-dog-food');
    expect(result.current.selectedSubtotal).not.toBe(mockCartState.selectedSubtotal);
  });

  it('iss-0071 keeps the guest checkout line after login merges a member cart', () => {
    const guestLine = cartItem({
      id: 'guest-line',
      variantId: 'var-guest',
      quantity: 1,
      price: 100,
      productId: 'prod-guest',
    });
    selectCart([guestLine]);

    const { result, rerender } = renderHook(() => useCheckoutCartSelection());

    expect(result.current.selectedItems).toHaveLength(1);
    expect(result.current.selectedItems[0]?.quantity).toBe(1);
    expect(result.current.selectedItemCount).toBe(1);
    expect(result.current.selectedSubtotal).toBe(100);

    const mergedGuestLine = cartItem({
      id: 'member-line-same-variant',
      variantId: 'var-guest',
      quantity: 4,
      price: 100,
      productId: 'prod-guest',
    });
    const memberOnlyLine = cartItem({
      id: 'member-line-extra',
      variantId: 'var-member',
      quantity: 2,
      price: 250,
      productId: 'prod-member',
    });

    act(() => {
      mockAuthState.isAuthenticated = true;
      selectCart([mergedGuestLine, memberOnlyLine]);
    });
    rerender();

    expect(result.current.selectedItems.map((item) => item.variantId)).toEqual(['var-guest']);
    expect(result.current.selectedItems[0]?.id).toBe('member-line-same-variant');
    expect(result.current.selectedItems[0]?.quantity).toBe(1);
    expect(result.current.selectedItemCount).toBe(1);
    expect(result.current.selectedSubtotal).toBe(100);
    expect(result.current.selectedItemsByStore).toHaveLength(1);
    expect(result.current.selectedItemsByStore[0]?.items).toHaveLength(1);
    expect(result.current.includeCartItemIds).toBe(false);
  });

  it('shows every selected line when checkout did not start as a guest', () => {
    mockAuthState.isAuthenticated = true;
    const memberLine = cartItem({
      id: 'member-line',
      variantId: 'var-member',
      quantity: 2,
      price: 250,
      productId: 'prod-member',
    });
    const otherLine = cartItem({
      id: 'member-line-2',
      variantId: 'var-other',
      quantity: 1,
      price: 80,
      productId: 'prod-other',
    });
    selectCart([memberLine, otherLine]);

    const { result } = renderHook(() => useCheckoutCartSelection());

    expect(result.current.selectedItems.map((item) => item.variantId)).toEqual([
      'var-member',
      'var-other',
    ]);
    expect(result.current.selectedItemCount).toBe(3);
    expect(result.current.includeCartItemIds).toBe(true);
  });
});
