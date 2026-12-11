'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { ApolloCache } from '@apollo/client';
import { getApolloContext, useMutation, useQuery } from '@apollo/client/react';
import { toast } from 'sonner';
import { showAddedToCartToast } from '@/components/atoms/SavedProductToast/SavedProductToast';
import {
  AddToCartDocument,
  CartDocument,
  MergeCartDocument,
  RemoveCartItemDocument,
  UpdateCartItemDocument,
  type CartQuery,
} from '@/lib/graphql/generated/graphql';
import { bumpCartEpoch } from '@/lib/cart/cartCacheGuard';
import {
  computeCartItemCount,
  computeCartSubtotal,
  groupCartItemsByStore,
  isCartItemOutOfStock,
  type StoreCartGroup,
} from '@/lib/cart/cartUtils';
import { SUSPENDED_STORE_ITEM_REMOVED_WARNING_CODE } from '@/lib/constants/storeSuspensionHoldCopy';
import { getErrorMessage } from '@/lib/errors/getErrorMessage';
import { useAuth } from '@/lib/hooks/useAuth';
import { ensureSessionId, hydrateSessionId, rotateSessionId } from '@/lib/session';
import { mapStoreSuspendedCartError } from '@/lib/store-suspension/mapSuspensionErrors';

const QUANTITY_CAPPED_WARNING_CODE = 'QUANTITY_CAPPED';
const QUANTITY_CAPPED_TOAST_MESSAGE = 'ปรับจำนวนสินค้าตามสต็อกที่มีแล้ว';

export type CartWarning = NonNullable<CartQuery['cart']['warnings']>[number];

export type CartContextValue = {
  cart: CartQuery['cart'] | null;
  items: CartQuery['cart']['items'];
  itemsByStore: StoreCartGroup[];
  itemCount: number;
  subtotal: number;
  selectedItems: CartQuery['cart']['items'];
  selectedItemsByStore: StoreCartGroup[];
  selectedItemCount: number;
  selectedSubtotal: number;
  allItemsSelected: boolean;
  isItemSelected: (itemId: string) => boolean;
  isStoreSelected: (storeId: string) => boolean;
  toggleItemSelected: (itemId: string) => void;
  setStoreSelected: (storeId: string, selected: boolean) => void;
  setAllSelected: (selected: boolean) => void;
  loading: boolean;
  error: Error | undefined;
  warnings: CartWarning[];
  hasSuspendedStoreItemRemovedWarning: boolean;
  addItem: (variantId: string, quantity?: number) => Promise<void>;
  updateItem: (itemId: string, quantity: number) => Promise<void>;
  changeItemVariant: (itemId: string, variantId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  pruneDeselectedIds: (itemIds: string[]) => void;
  refetch: () => Promise<unknown>;
  /**
   * Set remaining quantities after a pinned checkout order, without success toasts.
   * Quantity <= 0 removes the line.
   */
  adjustCheckoutLines: (adjustments: Array<{ itemId: string; quantity: number }>) => Promise<void>;
};

const CartContext = createContext<CartContextValue | null>(null);

const CART_SELECTION_STORAGE_KEY = 'sopet.cart.deselected';

function loadDeselectedIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(CART_SELECTION_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function toHookError(error: unknown): Error | undefined {
  if (!error) return undefined;
  return error as Error;
}

function getSessionIdForCart(): string {
  return ensureSessionId();
}

/**
 * Re-point the watched Cart query at whatever cart the server just returned.
 * Required when the mutation cart id differs from the previously cached cart
 * (guest→customer merge, identity flip on @Public cart routes, cart recreate).
 * Without this, Apollo only writes the new CartType entity and ROOT_QUERY.cart
 * keeps referencing the stale (often empty) cart until a full page refresh.
 */
function writeCartToQuery(cache: ApolloCache, cart: CartQuery['cart']): void {
  // Any cart we publish is newer than Cart queries already in flight.
  bumpCartEpoch();
  cache.writeQuery({
    query: CartDocument,
    variables: { sessionId: getSessionIdForCart() },
    data: { cart },
  });
}

type CartWriteContext = {
  cartItemId?: string;
  cartGeneration?: number;
};

function readCartWriteContext(context: unknown): CartWriteContext {
  if (!context || typeof context !== 'object') return {};
  const record = context as CartWriteContext;
  return {
    cartItemId: typeof record.cartItemId === 'string' ? record.cartItemId : undefined,
    cartGeneration: typeof record.cartGeneration === 'number' ? record.cartGeneration : undefined,
  };
}

function withQuantity(
  items: CartQuery['cart']['items'],
  itemId: string,
  quantity: number,
): CartQuery['cart']['items'] {
  if (quantity <= 0) {
    return items.filter((item) => item.id !== itemId);
  }
  return items.map((item) => (item.id === itemId ? { ...item, quantity } : item));
}

/**
 * Guest session is always sent. The backend prefers the JWT customer when that
 * token is present. Omitting sessionId while the client thinks the shopper is
 * signed in makes a request with no JWT fail as CART_IDENTITY_REQUIRED (iss-0076).
 */
function cartMutationSessionId(): string {
  return getSessionIdForCart();
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const apollo = useContext(getApolloContext());
  const wasAuthenticatedRef = useRef(isAuthenticated);
  // Cart query identity does not change on logout, so Apollo can keep serving
  // the customer cart. Hide that exact cart id until a different cart arrives.
  const [hiddenCartId, setHiddenCartId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  // Serialize cart mutations against explicit refetches so a slow in-flight Cart
  // response cannot land after a mutation and wipe the items the mutation wrote.
  const cartOpLockRef = useRef(Promise.resolve());
  /** Latest absolute qty requested per line while update mutations are in flight. */
  const quantityIntentRef = useRef(new Map<string, number>());
  /** Monotonic id of the latest quantity edit per line. Older responses must not write. */
  const quantityGenerationRef = useRef(new Map<string, number>());
  const quantityClockRef = useRef(0);

  // `sessionId` is null during SSR / before BFF hydrate, which flips the
  // derived `loading` state between the server and the first client render.
  // Track hydration so the initial client render matches the server output.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    let cancelled = false;
    void hydrateSessionId()
      .then((id) => {
        if (cancelled) return;
        setSessionId(id);
        setHydrated(true);
      })
      .catch(() => {
        if (cancelled) return;
        // Fallback: local ensure still kicks off BFF sync.
        setSessionId(ensureSessionId());
        setHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const { data, loading, error, refetch } = useQuery(CartDocument, {
    variables: { sessionId: sessionId ?? undefined },
    skip: !sessionId,
    // cache-first: mutations writeQuery the authoritative cart; explicit refetchCart
    // covers post-checkout / post-login. Avoids cache-and-network races where a
    // stale in-flight Cart response overwrites items a mutation just wrote.
    fetchPolicy: 'cache-first',
  });

  const [addToCartMutation] = useMutation(AddToCartDocument, {
    update: (cache, { data }) => {
      if (data?.addToCart) {
        writeCartToQuery(cache, data.addToCart);
      }
    },
  });
  const [updateCartItemMutation] = useMutation(UpdateCartItemDocument, {
    // Skip normalized writes so an older response cannot clobber a newer quantity.
    // The update callback publishes a result only when it is still the latest edit.
    fetchPolicy: 'no-cache',
    update: (cache, { data }, options) => {
      const ctx = readCartWriteContext(options?.context);
      if (
        ctx.cartItemId &&
        ctx.cartGeneration != null &&
        quantityGenerationRef.current.get(ctx.cartItemId) !== ctx.cartGeneration
      ) {
        return;
      }
      if (ctx.cartItemId) {
        quantityIntentRef.current.delete(ctx.cartItemId);
      }
      if (data?.updateCartItem) {
        writeCartToQuery(cache, data.updateCartItem);
      }
    },
  });
  const [removeCartItemMutation] = useMutation(RemoveCartItemDocument, {
    fetchPolicy: 'no-cache',
    update: (cache, { data }, options) => {
      const ctx = readCartWriteContext(options?.context);
      if (
        ctx.cartItemId &&
        ctx.cartGeneration != null &&
        quantityGenerationRef.current.get(ctx.cartItemId) !== ctx.cartGeneration
      ) {
        return;
      }
      if (ctx.cartItemId) {
        quantityIntentRef.current.delete(ctx.cartItemId);
      }
      if (data?.removeCartItem) {
        writeCartToQuery(cache, data.removeCartItem);
      }
    },
  });
  const [mergeCartMutation] = useMutation(MergeCartDocument, {
    update: (cache, { data }) => {
      if (data?.mergeCart) {
        writeCartToQuery(cache, data.mergeCart);
      }
    },
  });

  const withCartOpLock = useCallback(async <T,>(operation: () => Promise<T>): Promise<T> => {
    const run = cartOpLockRef.current.then(operation, operation);
    cartOpLockRef.current = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }, []);

  const cart = data?.cart ?? null;
  const visibleCart = hiddenCartId && cart?.id === hiddenCartId ? null : cart;
  const items = useMemo(() => visibleCart?.items ?? [], [visibleCart]);
  const warnings = useMemo(() => cart?.warnings ?? [], [cart]);
  const hasSuspendedStoreItemRemovedWarning = useMemo(
    () => warnings.some((warning) => warning.code === SUSPENDED_STORE_ITEM_REMOVED_WARNING_CODE),
    [warnings],
  );

  const quantityCapToastKeyRef = useRef('');
  useEffect(() => {
    const capped = warnings.filter((warning) => warning.code === QUANTITY_CAPPED_WARNING_CODE);
    if (capped.length === 0) {
      return;
    }
    const key = capped.map((warning) => `${warning.variantId ?? ''}:${warning.message}`).join('|');
    if (key === quantityCapToastKeyRef.current) {
      return;
    }
    quantityCapToastKeyRef.current = key;
    toast.warning(QUANTITY_CAPPED_TOAST_MESSAGE);
  }, [warnings]);

  const itemsByStore = useMemo(() => groupCartItemsByStore(items), [items]);
  const itemCount = useMemo(() => computeCartItemCount(items), [items]);
  const subtotal = useMemo(() => computeCartSubtotal(items), [items]);

  // Selection is modeled as the set of explicitly de-selected item ids, so newly
  // added items default to selected without needing to reconcile against the cart.
  const [deselectedIds, setDeselectedIds] = useState<Set<string>>(
    () => new Set(loadDeselectedIds()),
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem(
        CART_SELECTION_STORAGE_KEY,
        JSON.stringify(Array.from(deselectedIds)),
      );
    } catch {
      // ignore storage failures (private mode / quota)
    }
  }, [deselectedIds]);

  const selectableItems = useMemo(
    () => items.filter((item) => !isCartItemOutOfStock(item)),
    [items],
  );

  // Out-of-stock lines cannot be checked out — keep them out of the selection set.
  const selectedItems = useMemo(
    () => selectableItems.filter((item) => !deselectedIds.has(item.id)),
    [selectableItems, deselectedIds],
  );
  const selectedItemsByStore = useMemo(() => groupCartItemsByStore(selectedItems), [selectedItems]);
  const selectedItemCount = useMemo(() => computeCartItemCount(selectedItems), [selectedItems]);
  const selectedSubtotal = useMemo(() => computeCartSubtotal(selectedItems), [selectedItems]);
  const allItemsSelected =
    selectableItems.length > 0 && selectableItems.every((item) => !deselectedIds.has(item.id));

  const isItemSelected = useCallback(
    (itemId: string) => {
      const item = items.find((entry) => entry.id === itemId);
      if (item && isCartItemOutOfStock(item)) {
        return false;
      }
      return !deselectedIds.has(itemId);
    },
    [deselectedIds, items],
  );

  const isStoreSelected = useCallback(
    (storeId: string) => {
      const group = itemsByStore.find((entry) => entry.storeId === storeId);
      if (!group || group.items.length === 0) return false;
      const selectable = group.items.filter((item) => !isCartItemOutOfStock(item));
      if (selectable.length === 0) return false;
      return selectable.every((item) => !deselectedIds.has(item.id));
    },
    [itemsByStore, deselectedIds],
  );

  const toggleItemSelected = useCallback(
    (itemId: string) => {
      const item = items.find((entry) => entry.id === itemId);
      if (item && isCartItemOutOfStock(item)) {
        return;
      }
      setDeselectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(itemId)) {
          next.delete(itemId);
        } else {
          next.add(itemId);
        }
        return next;
      });
    },
    [items],
  );

  const setStoreSelected = useCallback(
    (storeId: string, selected: boolean) => {
      const group = itemsByStore.find((entry) => entry.storeId === storeId);
      if (!group) return;
      setDeselectedIds((prev) => {
        const next = new Set(prev);
        for (const item of group.items) {
          if (isCartItemOutOfStock(item)) {
            next.add(item.id);
            continue;
          }
          if (selected) {
            next.delete(item.id);
          } else {
            next.add(item.id);
          }
        }
        return next;
      });
    },
    [itemsByStore],
  );

  const setAllSelected = useCallback(
    (selected: boolean) => {
      setDeselectedIds(() => {
        if (!selected) {
          return new Set(items.map((item) => item.id));
        }
        // Keep OOS lines deselected when selecting all.
        return new Set(items.filter((item) => isCartItemOutOfStock(item)).map((item) => item.id));
      });
    },
    [items],
  );

  const pruneDeselectedIds = useCallback((itemIds: string[]) => {
    if (itemIds.length === 0) return;
    setDeselectedIds((prev) => {
      const next = new Set(prev);
      for (const itemId of itemIds) {
        next.delete(itemId);
      }
      return next;
    });
  }, []);

  const runCartMutation = useCallback(
    async (operation: () => Promise<unknown>, errorMessage: string) => {
      await withCartOpLock(async () => {
        try {
          const result = (await operation()) as
            | {
                errors?: Array<{ message: string; extensions?: { code?: unknown } }>;
              }
            | undefined
            | null;
          if (result?.errors?.length) {
            throw Object.assign(new Error(result.errors[0]?.message ?? errorMessage), {
              errors: result.errors,
            });
          }
        } catch (mutationError) {
          const suspendedMessage = mapStoreSuspendedCartError(mutationError);
          const message = suspendedMessage ?? getErrorMessage(mutationError, errorMessage);
          toast.error(message);
          throw mutationError;
        }
      });
    },
    [withCartOpLock],
  );

  const refetchCart = useCallback(() => withCartOpLock(() => refetch()), [refetch, withCartOpLock]);

  const writeOptimisticQuantity = useCallback(
    (itemId: string, quantity: number): CartQuery['cart'] | null => {
      const cache = apollo.client?.cache;
      if (!cache) return null;
      const variables = { sessionId: getSessionIdForCart() };
      const existing = cache.readQuery({ query: CartDocument, variables });
      if (!existing?.cart) return null;
      const snapshot = existing.cart;
      bumpCartEpoch();
      cache.writeQuery({
        query: CartDocument,
        variables,
        data: {
          cart: { ...snapshot, items: withQuantity(snapshot.items, itemId, quantity) },
        },
      });
      return snapshot;
    },
    [apollo.client],
  );

  const restoreCartSnapshot = useCallback(
    (itemId: string, generation: number, snapshot: CartQuery['cart'] | null) => {
      const cache = apollo.client?.cache;
      if (!cache || !snapshot) return;
      if (quantityGenerationRef.current.get(itemId) !== generation) return;
      writeCartToQuery(cache, snapshot);
    },
    [apollo.client],
  );

  const addItem = useCallback(
    async (variantId: string, quantity = 1) => {
      await runCartMutation(async () => {
        const result = await addToCartMutation({
          variables: {
            input: {
              variantId,
              quantity,
              sessionId: cartMutationSessionId(),
            },
          },
        });
        showAddedToCartToast();
        return result;
      }, 'ไม่สามารถเพิ่มสินค้าลงตะกร้าได้');
    },
    [addToCartMutation, runCartMutation],
  );

  const updateItem = useCallback(
    async (itemId: string, quantity: number) => {
      // Coalesce rapid +/- clicks onto the latest absolute quantity (SF-CART-020).
      // Publish that quantity immediately so an older response cannot bounce the
      // control or put a removed line back (iss-0076).
      const generation = ++quantityClockRef.current;
      quantityGenerationRef.current.set(itemId, generation);
      quantityIntentRef.current.set(itemId, quantity);
      const snapshot = writeOptimisticQuantity(itemId, quantity);
      const sessionArg = cartMutationSessionId();

      try {
        await runCartMutation(async () => {
          if (quantityGenerationRef.current.get(itemId) !== generation) {
            return {};
          }
          const target = quantityIntentRef.current.get(itemId);
          if (target === undefined) {
            return {};
          }
          quantityIntentRef.current.delete(itemId);
          const context = { cartItemId: itemId, cartGeneration: generation };

          if (target <= 0) {
            const result = await removeCartItemMutation({
              context,
              variables: {
                input: {
                  itemId,
                  sessionId: sessionArg,
                },
              },
            });
            if (quantityGenerationRef.current.get(itemId) === generation) {
              toast.success('ลบสินค้าออกจากตะกร้าแล้ว');
            }
            return result;
          }

          return updateCartItemMutation({
            context,
            variables: {
              input: {
                itemId,
                quantity: target,
                sessionId: sessionArg,
              },
            },
          });
        }, 'ไม่สามารถอัปเดตจำนวนสินค้าได้');
      } catch (mutationError) {
        restoreCartSnapshot(itemId, generation, snapshot);
        throw mutationError;
      }
    },
    [
      removeCartItemMutation,
      restoreCartSnapshot,
      runCartMutation,
      updateCartItemMutation,
      writeOptimisticQuantity,
    ],
  );

  // The backend has no dedicated "change variant" mutation. Changing only the
  // quantity is a plain update; switching variant is modeled as adding the new
  // variant with the chosen quantity and removing the old line.
  const changeItemVariant = useCallback(
    async (itemId: string, variantId: string, quantity: number) => {
      const target = items.find((item) => item.id === itemId);
      if (!target) {
        return;
      }

      const nextQuantity = Math.max(quantity, 1);
      const sameVariant = target.variantId === variantId;
      if (sameVariant && target.quantity === nextQuantity) {
        return;
      }

      const sessionArg = cartMutationSessionId();

      if (sameVariant) {
        await runCartMutation(
          () =>
            updateCartItemMutation({
              variables: { input: { itemId, quantity: nextQuantity, sessionId: sessionArg } },
            }),
          'ไม่สามารถเปลี่ยนตัวเลือกสินค้าได้',
        );
      } else {
        await runCartMutation(async () => {
          await addToCartMutation({
            variables: {
              input: { variantId, quantity: nextQuantity, sessionId: sessionArg },
            },
          });
          return removeCartItemMutation({
            variables: { input: { itemId, sessionId: sessionArg } },
          });
        }, 'ไม่สามารถเปลี่ยนตัวเลือกสินค้าได้');
      }

      toast.success('เปลี่ยนตัวเลือกสินค้าแล้ว');
    },
    [addToCartMutation, items, removeCartItemMutation, runCartMutation, updateCartItemMutation],
  );

  const adjustCheckoutLines = useCallback(
    async (adjustments: Array<{ itemId: string; quantity: number }>) => {
      if (adjustments.length === 0) return;

      const activeSessionId = getSessionIdForCart();
      const sessionArg = isAuthenticated ? undefined : activeSessionId;

      await runCartMutation(async () => {
        for (const adjustment of adjustments) {
          if (adjustment.quantity <= 0) {
            await removeCartItemMutation({
              variables: {
                input: { itemId: adjustment.itemId, sessionId: sessionArg },
              },
            });
            continue;
          }

          await updateCartItemMutation({
            variables: {
              input: {
                itemId: adjustment.itemId,
                quantity: adjustment.quantity,
                sessionId: sessionArg,
              },
            },
          });
        }
      }, 'ไม่สามารถอัปเดตจำนวนสินค้าได้');
    },
    [isAuthenticated, removeCartItemMutation, runCartMutation, updateCartItemMutation],
  );

  const removeItem = useCallback(
    async (itemId: string) => {
      const generation = ++quantityClockRef.current;
      quantityGenerationRef.current.set(itemId, generation);
      quantityIntentRef.current.set(itemId, 0);
      const snapshot = writeOptimisticQuantity(itemId, 0);
      const sessionArg = cartMutationSessionId();

      try {
        await runCartMutation(
          () =>
            removeCartItemMutation({
              context: { cartItemId: itemId, cartGeneration: generation },
              variables: {
                input: {
                  itemId,
                  sessionId: sessionArg,
                },
              },
            }),
          'ไม่สามารถลบสินค้าออกจากตะกร้าได้',
        );
        if (quantityGenerationRef.current.get(itemId) === generation) {
          toast.success('ลบสินค้าออกจากตะกร้าแล้ว');
        }
      } catch (mutationError) {
        restoreCartSnapshot(itemId, generation, snapshot);
        throw mutationError;
      }
    },
    [removeCartItemMutation, restoreCartSnapshot, runCartMutation, writeOptimisticQuantity],
  );

  useEffect(() => {
    const wasAuthenticated = wasAuthenticatedRef.current;
    const becameAuthenticated = isAuthenticated && !wasAuthenticated;
    const loggedOut = !isAuthenticated && wasAuthenticated;
    wasAuthenticatedRef.current = isAuthenticated;

    if (loggedOut) {
      // The watched Cart query is keyed by guest session id, so the customer
      // cart written while signed in stays on screen after logout (cache-first).
      setHiddenCartId(cart?.id ?? 'signed-out');
      const cache = apollo?.client?.cache;
      if (cache) {
        writeCartToQuery(cache, {
          __typename: 'CartType',
          id: 'signed-out',
          sessionId: getSessionIdForCart(),
          customerId: null,
          items: [],
          warnings: [],
        } as CartQuery['cart']);
      }
      return;
    }

    if (!becameAuthenticated || typeof window === 'undefined') {
      return;
    }

    setHiddenCartId(null);

    const guestSessionId = getSessionIdForCart();

    void mergeCartMutation({
      variables: { sessionId: guestSessionId },
    })
      .then(async () => {
        // SOPET-M-10: rotate guest session after merge so the old id cannot be reused.
        try {
          const next = await rotateSessionId();
          setSessionId(next);
        } catch {
          // Non-fatal — cart already merged under the authenticated customer.
        }
        await refetchCart();
      })
      .catch(() => {
        toast.error('ไม่สามารถรวมตะกร้าหลังเข้าสู่ระบบได้');
      });
  }, [apollo, cart?.id, isAuthenticated, mergeCartMutation, refetchCart]);

  const value = useMemo<CartContextValue>(
    () => ({
      cart: visibleCart,
      items,
      itemsByStore,
      itemCount,
      subtotal,
      selectedItems,
      selectedItemsByStore,
      selectedItemCount,
      selectedSubtotal,
      allItemsSelected,
      isItemSelected,
      isStoreSelected,
      toggleItemSelected,
      setStoreSelected,
      setAllSelected,
      loading: !hydrated || (Boolean(sessionId) && loading),
      error: toHookError(error),
      warnings,
      hasSuspendedStoreItemRemovedWarning,
      addItem,
      updateItem,
      changeItemVariant,
      removeItem,
      pruneDeselectedIds,
      refetch: () => refetchCart(),
      adjustCheckoutLines,
    }),
    [
      addItem,
      allItemsSelected,
      visibleCart,
      changeItemVariant,
      error,
      hasSuspendedStoreItemRemovedWarning,
      hydrated,
      isItemSelected,
      isStoreSelected,
      itemCount,
      items,
      itemsByStore,
      loading,
      adjustCheckoutLines,
      pruneDeselectedIds,
      refetchCart,
      removeItem,
      selectedItemCount,
      selectedItems,
      selectedItemsByStore,
      selectedSubtotal,
      sessionId,
      setAllSelected,
      setStoreSelected,
      subtotal,
      toggleItemSelected,
      updateItem,
      warnings,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }

  return context;
}
