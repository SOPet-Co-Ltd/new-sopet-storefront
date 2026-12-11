'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import type {
  AppliedPlatformPromotion,
  AppliedStorePromotion,
} from '@/lib/checkout/appliedPromotionTypes';
import {
  flattenStorePromotionCodes,
  normalizeStorePromotionsByStoreId,
} from '@/lib/checkout/appliedPromotionTypes';

export type CheckoutStep = 'shipping' | 'payment' | 'review';

export type PaymentMethod =
  'promptpay' | 'card' | 'cod' | 'bank_transfer' | 'truemoney' | 'shopeepay';

export type ShippingSelection = {
  shippingOptionId: string;
  shippingFee?: number;
};

export type CheckoutState = {
  step: CheckoutStep;
  shippingByStoreId: Record<string, ShippingSelection>;
  selectedAddressId: string | null;
  platformPromotions: AppliedPlatformPromotion[];
  storePromotionsByStoreId: Record<string, AppliedStorePromotion[]>;
  /** Server previewStackedPromotions discount — drives checkout totals when set. */
  stackedPromotionDiscountTotal: number | null;
  paymentMethod: PaymentMethod | null;
  requiredStoreIds: string[];
};

function createInitialCheckoutState(): CheckoutState {
  return {
    step: 'shipping',
    shippingByStoreId: {},
    selectedAddressId: null,
    platformPromotions: [],
    storePromotionsByStoreId: {},
    stackedPromotionDiscountTotal: null,
    paymentMethod: null,
    requiredStoreIds: [],
  };
}

export type CheckoutContextValue = CheckoutState & {
  isSubmitting: boolean;
  setIsSubmitting: (value: boolean) => void;
  setStep: (step: CheckoutStep) => void;
  setShipping: (storeId: string, selection: ShippingSelection) => void;
  setAddress: (addressId: string | null) => void;
  setPlatformPromotions: (promotions: AppliedPlatformPromotion[]) => void;
  addPlatformPromotion: (promotion: AppliedPlatformPromotion) => void;
  removePlatformPromotion: (code: string) => void;
  appendStorePromotion: (storeId: string, promotion: AppliedStorePromotion) => void;
  removeStorePromotion: (storeId: string, code: string) => void;
  setStorePromotionsForStore: (storeId: string, promotions: AppliedStorePromotion[]) => void;
  setStorePromotions: (updates: Record<string, AppliedStorePromotion[]>) => void;
  setStackedPromotionDiscountTotal: (amount: number | null) => void;
  setPaymentMethod: (method: PaymentMethod | null) => void;
  setRequiredStoreIds: (storeIds: string[]) => void;
  canAdvanceToPayment: () => boolean;
  canAdvanceToReview: () => boolean;
  reset: () => void;
};

const CheckoutContext = createContext<CheckoutContextValue | null>(null);

function hasShippingForAllStores(
  requiredStoreIds: string[],
  shippingByStoreId: Record<string, ShippingSelection>,
): boolean {
  if (requiredStoreIds.length === 0) {
    return false;
  }

  return requiredStoreIds.every((storeId) => Boolean(shippingByStoreId[storeId]?.shippingOptionId));
}

export function CheckoutProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CheckoutState>(createInitialCheckoutState);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const reset = useCallback(() => {
    setState(createInitialCheckoutState());
    setIsSubmitting(false);
  }, []);

  const canAdvanceToPayment = useCallback(() => {
    return hasShippingForAllStores(state.requiredStoreIds, state.shippingByStoreId);
  }, [state.requiredStoreIds, state.shippingByStoreId]);

  const canAdvanceToReview = useCallback(() => {
    return state.paymentMethod !== null;
  }, [state.paymentMethod]);

  const setStep = useCallback((step: CheckoutStep) => {
    setState((prev) => {
      if (
        step === 'payment' &&
        !hasShippingForAllStores(prev.requiredStoreIds, prev.shippingByStoreId)
      ) {
        return prev;
      }

      if (step === 'review' && prev.paymentMethod === null) {
        return prev;
      }

      return { ...prev, step };
    });
  }, []);

  const setShipping = useCallback((storeId: string, selection: ShippingSelection) => {
    setState((prev) => ({
      ...prev,
      shippingByStoreId: {
        ...prev.shippingByStoreId,
        [storeId]: selection,
      },
    }));
  }, []);

  const setAddress = useCallback((addressId: string | null) => {
    setState((prev) => ({ ...prev, selectedAddressId: addressId }));
  }, []);

  const setPlatformPromotions = useCallback((promotions: AppliedPlatformPromotion[]) => {
    setState((prev) =>
      prev.platformPromotions === promotions ? prev : { ...prev, platformPromotions: promotions },
    );
  }, []);

  const addPlatformPromotion = useCallback((promotion: AppliedPlatformPromotion) => {
    setState((prev) => {
      const exists = prev.platformPromotions.some(
        (applied) => applied.code.toUpperCase() === promotion.code.toUpperCase(),
      );
      if (exists) {
        return prev;
      }
      return { ...prev, platformPromotions: [...prev.platformPromotions, promotion] };
    });
  }, []);

  const removePlatformPromotion = useCallback((code: string) => {
    const normalized = code.trim().toUpperCase();
    setState((prev) => ({
      ...prev,
      platformPromotions: prev.platformPromotions.filter(
        (promotion) => promotion.code.toUpperCase() !== normalized,
      ),
    }));
  }, []);

  const appendStorePromotion = useCallback((storeId: string, promotion: AppliedStorePromotion) => {
    setState((prev) => {
      const lane = prev.storePromotionsByStoreId[storeId] ?? [];
      const exists = lane.some(
        (applied) => applied.code.toUpperCase() === promotion.code.toUpperCase(),
      );
      if (exists) {
        return prev;
      }
      return {
        ...prev,
        storePromotionsByStoreId: {
          ...prev.storePromotionsByStoreId,
          [storeId]: [...lane, promotion],
        },
      };
    });
  }, []);

  const removeStorePromotion = useCallback((storeId: string, code: string) => {
    const normalized = code.trim().toUpperCase();
    setState((prev) => {
      const lane = prev.storePromotionsByStoreId[storeId] ?? [];
      const nextLane = lane.filter((promotion) => promotion.code.toUpperCase() !== normalized);
      const storePromotionsByStoreId = { ...prev.storePromotionsByStoreId };
      if (nextLane.length === 0) {
        delete storePromotionsByStoreId[storeId];
      } else {
        storePromotionsByStoreId[storeId] = nextLane;
      }
      return { ...prev, storePromotionsByStoreId };
    });
  }, []);

  const setStorePromotionsForStore = useCallback(
    (storeId: string, promotions: AppliedStorePromotion[]) => {
      setState((prev) => {
        const storePromotionsByStoreId = { ...prev.storePromotionsByStoreId };
        if (promotions.length === 0) {
          delete storePromotionsByStoreId[storeId];
        } else {
          storePromotionsByStoreId[storeId] = promotions;
        }
        return { ...prev, storePromotionsByStoreId };
      });
    },
    [],
  );

  const setStorePromotions = useCallback((updates: Record<string, AppliedStorePromotion[]>) => {
    setState((prev) => {
      const normalized = normalizeStorePromotionsByStoreId(updates);
      const unchanged = Object.entries(normalized).every(
        ([storeId, lane]) => prev.storePromotionsByStoreId[storeId] === lane,
      );
      if (unchanged) {
        return prev;
      }
      return {
        ...prev,
        storePromotionsByStoreId: {
          ...prev.storePromotionsByStoreId,
          ...normalized,
        },
      };
    });
  }, []);

  const setStackedPromotionDiscountTotal = useCallback((amount: number | null) => {
    setState((prev) =>
      prev.stackedPromotionDiscountTotal === amount
        ? prev
        : { ...prev, stackedPromotionDiscountTotal: amount },
    );
  }, []);

  const setPaymentMethod = useCallback((method: PaymentMethod | null) => {
    setState((prev) => ({ ...prev, paymentMethod: method }));
  }, []);

  const setRequiredStoreIds = useCallback((storeIds: string[]) => {
    setState((prev) => ({ ...prev, requiredStoreIds: storeIds }));
  }, []);

  const value = useMemo<CheckoutContextValue>(
    () => ({
      ...state,
      isSubmitting,
      setIsSubmitting,
      setStep,
      setShipping,
      setAddress,
      setPlatformPromotions,
      addPlatformPromotion,
      removePlatformPromotion,
      appendStorePromotion,
      removeStorePromotion,
      setStorePromotionsForStore,
      setStorePromotions,
      setStackedPromotionDiscountTotal,
      setPaymentMethod,
      setRequiredStoreIds,
      canAdvanceToPayment,
      canAdvanceToReview,
      reset,
    }),
    [
      state,
      isSubmitting,
      setStep,
      setShipping,
      setAddress,
      setPlatformPromotions,
      addPlatformPromotion,
      removePlatformPromotion,
      appendStorePromotion,
      removeStorePromotion,
      setStorePromotionsForStore,
      setStorePromotions,
      setStackedPromotionDiscountTotal,
      setPaymentMethod,
      setRequiredStoreIds,
      canAdvanceToPayment,
      canAdvanceToReview,
      reset,
    ],
  );

  return <CheckoutContext.Provider value={value}>{children}</CheckoutContext.Provider>;
}

export function useCheckout(): CheckoutContextValue {
  const context = useContext(CheckoutContext);
  if (!context) {
    throw new Error('useCheckout must be used within CheckoutProvider');
  }
  return context;
}

/** Derived promotion lane codes for createOrder / preview. */
export function getCheckoutPromotionCodes(
  state: Pick<CheckoutState, 'platformPromotions' | 'storePromotionsByStoreId'>,
): { platformPromotionCodes: string[]; storePromotionCodes: string[] } {
  return {
    platformPromotionCodes: state.platformPromotions.map((promotion) => promotion.code),
    storePromotionCodes: flattenStorePromotionCodes(state.storePromotionsByStoreId),
  };
}
