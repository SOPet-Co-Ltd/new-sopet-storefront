import type { CartItem } from '@/lib/cart/cartUtils';

export const CHECKOUT_SELECTION_PIN_KEY = 'sopet.checkout.selectionPin';
export const CHECKOUT_SELECTION_PIN_CHANGED_EVENT = 'sopet-checkout-selection-pin-changed';

/**
 * Guest checkout lines captured before login.
 * Merge replaces cart line ids and, for a shared variant, adds quantities together.
 * Variant id + the quantity the guest already had is the stable identity.
 */
export type PinnedCheckoutLine = {
  variantId: string;
  quantity: number;
};

export type CheckoutCartAdjustment = {
  itemId: string;
  quantity: number;
};

export type PinnedCheckoutCartPlan = {
  items: CartItem[];
  /**
   * When false, a merged line is larger than the guest quantity. createOrder must
   * not receive cartItemIds, or the server deletes the member's remaining units.
   */
  includeCartItemIds: boolean;
  adjustments: CheckoutCartAdjustment[];
};

/** In-memory hold so leaving checkout for login does not drop the pin. */
let loginHold = false;

function readRaw(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(CHECKOUT_SELECTION_PIN_KEY);
  } catch {
    return null;
  }
}

function notifyChanged(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(CHECKOUT_SELECTION_PIN_CHANGED_EVENT));
}

export function readCheckoutSelectionPin(): PinnedCheckoutLine[] | null {
  const raw = readRaw();
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;

    const lines: PinnedCheckoutLine[] = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const variantId = (entry as { variantId?: unknown }).variantId;
      const quantity = (entry as { quantity?: unknown }).quantity;
      if (typeof variantId !== 'string' || variantId.length === 0) continue;
      if (typeof quantity !== 'number' || !Number.isFinite(quantity) || quantity < 1) continue;
      lines.push({ variantId, quantity });
    }

    return lines.length > 0 ? lines : null;
  } catch {
    return null;
  }
}

export function setCheckoutSelectionPin(lines: PinnedCheckoutLine[]): void {
  if (typeof window === 'undefined' || lines.length === 0) return;
  const next = JSON.stringify(lines);
  if (readRaw() === next) return;

  try {
    window.sessionStorage.setItem(CHECKOUT_SELECTION_PIN_KEY, next);
    notifyChanged();
  } catch {
    // ignore storage failures (private mode / quota)
  }
}

export function clearCheckoutSelectionPin(): void {
  if (typeof window === 'undefined') return;
  const hadPin = readRaw() != null;
  loginHold = false;

  try {
    window.sessionStorage.removeItem(CHECKOUT_SELECTION_PIN_KEY);
  } catch {
    return;
  }

  if (hadPin) notifyChanged();
}

export function getCheckoutSelectionPinSnapshot(): string | null {
  return readRaw();
}

export function subscribeCheckoutSelectionPin(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => undefined;
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === CHECKOUT_SELECTION_PIN_KEY || event.key === null) {
      onStoreChange();
    }
  };

  window.addEventListener('storage', handleStorage);
  window.addEventListener(CHECKOUT_SELECTION_PIN_CHANGED_EVENT, onStoreChange);

  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(CHECKOUT_SELECTION_PIN_CHANGED_EVENT, onStoreChange);
  };
}

export function holdCheckoutSelectionPinForLogin(): void {
  if (readCheckoutSelectionPin()) {
    loginHold = true;
  }
}

export function cancelCheckoutSelectionPinHold(): void {
  loginHold = false;
}

export function shouldRetainCheckoutSelectionPin(pathname: string): boolean {
  return pathname === '/login' || pathname.startsWith('/login/');
}

/** Keep the pin across the login round-trip. Any other leave ends this checkout. */
export function releaseCheckoutSelectionPinOnLeave(pathname?: string): void {
  if (typeof window === 'undefined') return;
  const path = pathname ?? window.location.pathname;
  const hold = loginHold;
  loginHold = false;
  if (hold || shouldRetainCheckoutSelectionPin(path)) return;
  clearCheckoutSelectionPin();
}

export function projectCartToCheckoutPin(
  items: CartItem[],
  lines: PinnedCheckoutLine[],
): PinnedCheckoutCartPlan {
  const wanted = new Map<string, number>();
  for (const line of lines) {
    if (!wanted.has(line.variantId)) {
      wanted.set(line.variantId, line.quantity);
    }
  }

  const checkoutItems: CartItem[] = [];
  const matched: Array<{ item: CartItem; checkoutQty: number }> = [];
  const seen = new Set<string>();

  for (const item of items) {
    if (seen.has(item.variantId)) continue;
    const pinnedQty = wanted.get(item.variantId);
    if (pinnedQty == null) continue;
    seen.add(item.variantId);
    const checkoutQty = Math.min(item.quantity, pinnedQty);
    if (checkoutQty < 1) continue;
    matched.push({ item, checkoutQty });
    checkoutItems.push(checkoutQty === item.quantity ? item : { ...item, quantity: checkoutQty });
  }

  const needsRemainder = matched.some(({ item, checkoutQty }) => item.quantity !== checkoutQty);

  return {
    items: checkoutItems,
    includeCartItemIds: !needsRemainder,
    adjustments: needsRemainder
      ? matched.map(({ item, checkoutQty }) => ({
          itemId: item.id,
          quantity: Math.max(item.quantity - checkoutQty, 0),
        }))
      : [],
  };
}
