'use client';

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  computeCartItemCount,
  computeCartSubtotal,
  groupCartItemsByStore,
  type CartItem,
  type StoreCartGroup,
} from '@/lib/cart/cartUtils';
import {
  clearBuyNowCheckout,
  getBuyNowCheckout,
  getBuyNowStorageSnapshot,
  subscribeBuyNowCheckout,
  toBuyNowCartItem,
} from '@/lib/checkout/buyNowCheckout';
import {
  getCheckoutSelectionPinSnapshot,
  projectCartToCheckoutPin,
  readCheckoutSelectionPin,
  setCheckoutSelectionPin,
  subscribeCheckoutSelectionPin,
} from '@/lib/checkout/checkoutSelectionPin';
import { useAuth } from '@/lib/hooks/useAuth';
import { useCart } from '@/lib/providers/CartProvider';
import { useCheckout } from '@/lib/providers/CheckoutProvider';

export const BUY_NOW_CHECKOUT_MODE = 'buy-now';

export type CheckoutCartSelection = {
  selectedItems: CartItem[];
  selectedItemsByStore: StoreCartGroup[];
  selectedItemCount: number;
  selectedSubtotal: number;
  loading: boolean;
  error: Error | undefined;
  isBuyNow: boolean;
  clearBuyNow: () => void;
  refetch: () => Promise<unknown>;
  pruneDeselectedIds: (itemIds: string[]) => void;
  /**
   * False when login merged extra quantity onto a guest variant. Those cart
   * line ids must not be sent to createOrder, which deletes the whole line.
   */
  includeCartItemIds: boolean;
  /** After a pinned order, shrink merged lines back to the member's remainder. */
  reconcilePinnedCart: () => Promise<void>;
};

async function noopReconcilePinnedCart(): Promise<void> {
  return undefined;
}

/**
 * Checkout line selection: either an active buy-now payload (cart untouched)
 * or the normal cart selected lines.
 *
 * Buy-now only applies when `/checkout?mode=buy-now` so a leftover session
 * cannot override a later cart checkout.
 *
 * While checkout is submitting, keep the pre-pay selection so totals stay
 * visible after createOrder clears the cart (and buy-now session) before leave.
 */
export function useCheckoutCartSelection(): CheckoutCartSelection {
  const cart = useCart();
  const { isAuthenticated } = useAuth();
  const { isSubmitting } = useCheckout();
  const searchParams = useSearchParams();
  const isBuyNowMode = searchParams.get('mode') === BUY_NOW_CHECKOUT_MODE;
  const buyNowSnapshot = useSyncExternalStore(
    subscribeBuyNowCheckout,
    getBuyNowStorageSnapshot,
    () => null,
  );

  const buyNowPayload = useMemo(() => {
    if (!isBuyNowMode) return null;
    return buyNowSnapshot ? getBuyNowCheckout() : null;
  }, [buyNowSnapshot, isBuyNowMode]);

  const buyNowItems = useMemo(
    () => (buyNowPayload ? [toBuyNowCartItem(buyNowPayload)] : null),
    [buyNowPayload],
  );

  const clearBuyNow = useCallback(() => {
    clearBuyNowCheckout();
  }, []);

  const pinSnapshot = useSyncExternalStore(
    subscribeCheckoutSelectionPin,
    getCheckoutSelectionPinSnapshot,
    () => null,
  );

  // Record the guest selection while checkout is open. Login merges the member
  // cart afterwards; this snapshot is what the in-progress checkout keeps.
  useEffect(() => {
    if (isBuyNowMode || buyNowItems || isAuthenticated || cart.loading) return;
    if (cart.selectedItems.length === 0) return;
    setCheckoutSelectionPin(
      cart.selectedItems.map((item) => ({
        variantId: item.variantId,
        quantity: item.quantity,
      })),
    );
  }, [buyNowItems, cart.loading, cart.selectedItems, isAuthenticated, isBuyNowMode]);

  const pinnedPlan = useMemo(() => {
    if (buyNowItems || !isAuthenticated || !pinSnapshot) return null;
    const lines = readCheckoutSelectionPin();
    if (!lines) return null;
    return projectCartToCheckoutPin(cart.selectedItems, lines);
  }, [buyNowItems, cart.selectedItems, isAuthenticated, pinSnapshot]);

  const reconcilePinnedCart = useCallback(async () => {
    const adjustments = pinnedPlan?.adjustments ?? [];
    if (adjustments.length === 0) return;
    await cart.adjustCheckoutLines(adjustments);
  }, [cart, pinnedPlan]);

  const liveSelection = useMemo((): CheckoutCartSelection => {
    if (buyNowItems) {
      return {
        selectedItems: buyNowItems,
        selectedItemsByStore: groupCartItemsByStore(buyNowItems),
        selectedItemCount: computeCartItemCount(buyNowItems),
        selectedSubtotal: computeCartSubtotal(buyNowItems),
        loading: false,
        error: undefined,
        isBuyNow: true,
        clearBuyNow,
        refetch: async () => undefined,
        pruneDeselectedIds: () => undefined,
        includeCartItemIds: false,
        reconcilePinnedCart: noopReconcilePinnedCart,
      };
    }

    const visibleItems = pinnedPlan ? pinnedPlan.items : cart.selectedItems;

    return {
      selectedItems: visibleItems,
      selectedItemsByStore: pinnedPlan
        ? groupCartItemsByStore(visibleItems)
        : cart.selectedItemsByStore,
      selectedItemCount: pinnedPlan ? computeCartItemCount(visibleItems) : cart.selectedItemCount,
      selectedSubtotal: pinnedPlan ? computeCartSubtotal(visibleItems) : cart.selectedSubtotal,
      loading: cart.loading,
      error: cart.error,
      isBuyNow: false,
      clearBuyNow,
      refetch: cart.refetch,
      pruneDeselectedIds: cart.pruneDeselectedIds,
      includeCartItemIds: pinnedPlan ? pinnedPlan.includeCartItemIds : true,
      reconcilePinnedCart: pinnedPlan ? reconcilePinnedCart : noopReconcilePinnedCart,
    };
  }, [
    buyNowItems,
    clearBuyNow,
    cart.selectedItems,
    cart.selectedItemsByStore,
    cart.selectedItemCount,
    cart.selectedSubtotal,
    cart.loading,
    cart.error,
    cart.refetch,
    cart.pruneDeselectedIds,
    pinnedPlan,
    reconcilePinnedCart,
  ]);

  const [frozenSelection, setFrozenSelection] = useState<{
    submitting: boolean;
    selection: CheckoutCartSelection | null;
  }>({ submitting: false, selection: null });

  const submitting = Boolean(isSubmitting);

  // Capture the paid selection on the first submitting render; clear when unlocked.
  if (submitting && !frozenSelection.submitting) {
    setFrozenSelection({ submitting: true, selection: liveSelection });
  } else if (!submitting && frozenSelection.submitting) {
    setFrozenSelection({ submitting: false, selection: null });
  }

  return submitting && frozenSelection.selection ? frozenSelection.selection : liveSelection;
}
