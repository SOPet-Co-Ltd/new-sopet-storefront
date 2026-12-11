import type { SavedPaymentMethod } from '@/lib/hooks/usePaymentMethods';
import { isBeamSavedPaymentMethod } from '@/lib/payment/savedPaymentMethod';

export type CheckoutCardEntryMode = 'saved' | 'new';

export function resolveDefaultSavedCardId(paymentMethods: SavedPaymentMethod[]): string | null {
  const usable = paymentMethods.filter(isBeamSavedPaymentMethod);
  if (usable.length === 0) {
    return null;
  }

  return usable.find((method) => method.isDefault)?.id ?? usable[0]?.id ?? null;
}

/** When the saved-card list changes (e.g. deleted in profile), drop stale selection. */
export function reconcileSavedCardSelectionAfterListChange(
  paymentMethods: SavedPaymentMethod[],
  selectedSavedCardId: string | null,
): {
  selectedSavedCardId: string | null;
  cardEntryMode: CheckoutCardEntryMode;
  shouldClearCvv: boolean;
} | null {
  if (!selectedSavedCardId) {
    return null;
  }

  const usable = paymentMethods.filter(isBeamSavedPaymentMethod);
  const stillExists = usable.some((method) => method.id === selectedSavedCardId);
  if (stillExists) {
    return null;
  }

  if (usable.length === 0) {
    return {
      selectedSavedCardId: null,
      cardEntryMode: 'new',
      shouldClearCvv: true,
    };
  }

  return {
    selectedSavedCardId: resolveDefaultSavedCardId(paymentMethods),
    cardEntryMode: 'saved',
    shouldClearCvv: true,
  };
}
