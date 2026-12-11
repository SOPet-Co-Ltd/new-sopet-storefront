'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  createSubmitCheckoutGuard,
  submitCheckout,
  SubmitCheckoutError,
} from '@/lib/checkout/submitCheckout';
import {
  PromotionValidationError,
  SoftPromotionIneligibilityError,
  promotionMinPurchaseMessage,
  promotionStoreMismatchMessage,
  validateCheckoutPromotionCode,
} from '@/lib/checkout/validateCheckoutPromotion';
import {
  mapGuestFormToCreateAddressInput,
  validateAuthInlineShippingForm,
  validateGuestCheckoutForm,
  validateOptionalCheckoutEmail,
  type GuestCheckoutField,
  type GuestCheckoutFormState,
} from '@/lib/checkout/guestCheckoutValidation';
import {
  parseStorePromotionConditions,
  toPromotionEstimateCartLines,
} from '@/lib/checkout/storePromotionUtils';
import {
  laneHasPromotionKind,
  promotionKindFromType,
  promotionKindLimitMessage,
} from '@/lib/checkout/promotionModalSelection';
import { validateSubtotalForPlatformPromotion } from '@/lib/checkout/promotionStackBasis';
import {
  prepareCardPayment,
  SavedCardCvvCancelledError,
  SaveNewCardBeforePayError,
} from '@/components/molecules/CheckoutPaymentSelection/checkoutCardPaymentBridge';
import { showSaveNewCardBeforePayToast } from '@/components/molecules/CheckoutPaymentSelection/showSaveNewCardBeforePayToast';
import { clearPendingCheckout, setPendingCheckout } from '@/lib/checkout/pendingCheckout';
import {
  CHECKOUT_PRICE_CHANGED_MESSAGE,
  CHECKOUT_PRICE_REFRESH_FAILED_MESSAGE,
} from '@/lib/checkout/refreshCheckoutPrices';
import { useRefreshCheckoutPrices } from '@/lib/checkout/useRefreshCheckoutPrices';
import { extractPromotionCode, getErrorMessage } from '@/lib/errors/getErrorMessage';
import { useAuth } from '@/lib/hooks/useAuth';
import type { UseAddressesResult } from '@/lib/hooks/useAddresses';
import { useCheckout as useCheckoutMutations } from '@/lib/hooks/useCheckout';
import { useCheckoutCartSelection } from '@/lib/hooks/useCheckoutCartSelection';
import { useCheckoutTotals } from '@/lib/hooks/useCheckoutTotals';
import { getCheckoutPromotionCodes, useCheckout } from '@/lib/providers/CheckoutProvider';
import {
  checkoutLoginRedirectUrl,
  shouldRedirectCheckoutToLogin,
} from '@/lib/checkout/checkoutSessionGuard';
import { hasClientSession } from '@/lib/graphql/authLink';
import { encryptCardSecurityCodeTransport } from '@/lib/payment/cardTransport';
import { buildSaveCardPayload } from '@/lib/payment/saveCard';
import { ensureSessionId } from '@/lib/session';

async function noopReconcilePinnedCart(): Promise<void> {
  return undefined;
}

export type AddressSubmitContext = {
  createAddress: UseAddressesResult['createAddress'];
  refetchAddresses: UseAddressesResult['refetch'];
  setAddress: (id: string | null) => void;
  saveAddressChecked: boolean;
  setFieldErrors: (errors: Partial<Record<GuestCheckoutField, string>>) => void;
  setShowFieldErrors: (show: boolean) => void;
  addressQueryError: Error | undefined;
  addressQueryLoading: boolean;
  addressCount: number;
};

export function useCheckoutSubmit(
  guestForm: GuestCheckoutFormState | null,
  options?: {
    addressSubmitContext?: AddressSubmitContext;
  },
) {
  const router = useRouter();
  const { isAuthenticated, customer } = useAuth();
  const {
    selectedItems: items,
    selectedItemsByStore,
    selectedSubtotal: subtotal,
    refetch,
    pruneDeselectedIds,
    isBuyNow,
    includeCartItemIds: pinIncludesCartItemIds = true,
    reconcilePinnedCart = noopReconcilePinnedCart,
  } = useCheckoutCartSelection();
  const checkoutMutations = useCheckoutMutations();
  const {
    step,
    shippingByStoreId,
    selectedAddressId,
    platformPromotions,
    paymentMethod,
    storePromotionsByStoreId,
    canAdvanceToPayment,
    canAdvanceToReview,
    setStep,
    setAddress,
    removePlatformPromotion,
    removeStorePromotion,
    isSubmitting,
    setIsSubmitting,
  } = useCheckout();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { finalPrice: payableTotalThb } = useCheckoutTotals();
  const refreshCheckoutPrices = useRefreshCheckoutPrices();
  const submitGuardRef = useRef(createSubmitCheckoutGuard());
  /** Sync lock so double-clicks before React re-renders are ignored. */
  const submittingRef = useRef(false);

  const addressSubmitContext = options?.addressSubmitContext;

  useEffect(() => {
    if (step === 'shipping' && canAdvanceToPayment()) {
      setStep('payment');
    }
  }, [canAdvanceToPayment, setStep, step]);

  useEffect(() => {
    if (step === 'payment' && canAdvanceToReview()) {
      setStep('review');
    }
  }, [canAdvanceToReview, setStep, step]);

  const isGuestCheckout = !isAuthenticated;

  const checkoutContext = useMemo(
    () => ({
      isAuthenticated: isAuthenticated && !isGuestCheckout,
      shippingByStoreId,
      selectedAddressId,
      ...getCheckoutPromotionCodes({ platformPromotions, storePromotionsByStoreId }),
      paymentMethod,
      // Guest session cookie is resolved at submit time — ensureSessionId
      // must not run during render (client components still SSR).
      sessionId: null as string | null,
    }),
    [
      isAuthenticated,
      isGuestCheckout,
      paymentMethod,
      platformPromotions,
      selectedAddressId,
      shippingByStoreId,
      storePromotionsByStoreId,
    ],
  );

  const isAuthPath = isAuthenticated && !isGuestCheckout;
  const addressQueryLoading = addressSubmitContext?.addressQueryLoading ?? false;
  const addressQueryError = addressSubmitContext?.addressQueryError;
  const addressCount = addressSubmitContext?.addressCount ?? 0;

  const isAuthInlineMode =
    isAuthPath && !addressQueryLoading && !addressQueryError && addressCount === 0;
  const isAuthSummaryMode =
    isAuthPath && !addressQueryLoading && !addressQueryError && addressCount > 0;
  const isAuthErrorMode = isAuthPath && Boolean(addressQueryError);

  const canSubmit =
    step === 'review' &&
    paymentMethod !== null &&
    items.length > 0 &&
    !(isAuthPath && (addressQueryLoading || addressQueryError));

  const beginSubmitting = useCallback(() => {
    if (submittingRef.current) {
      return false;
    }
    submittingRef.current = true;
    setIsSubmitting(true);
    // Drop any prior unpaid pending id so a reload mid-create cannot resume a
    // previous order's payment QR (SF-CHK-110).
    clearPendingCheckout();
    return true;
  }, [setIsSubmitting]);

  const endSubmitting = useCallback(() => {
    submittingRef.current = false;
    setIsSubmitting(false);
  }, [setIsSubmitting]);

  const executeSubmit = useCallback(
    async (overrideAddressId?: string | null): Promise<boolean> => {
      try {
        const cardPayment = paymentMethod === 'card' ? await prepareCardPayment() : undefined;

        const finalCardToken = cardPayment?.type === 'token' ? cardPayment.cardToken : undefined;
        const finalSavedPaymentMethodId =
          cardPayment?.type === 'saved' ? cardPayment.savedPaymentMethodId : undefined;
        // Defer vaulting to backend after paid — do not call addPaymentMethod before charge.
        // Encrypt PAN/name/expiry and CVV in the browser before GraphQL.
        const finalCardSecurityCodeCipher = cardPayment?.cardSecurityCode
          ? await encryptCardSecurityCodeTransport(cardPayment.cardSecurityCode)
          : undefined;
        const saveCard =
          cardPayment?.type === 'token' && cardPayment.saveCardForNextTime
            ? await buildSaveCardPayload({
                cardholderName: cardPayment.cardForm.cardName,
                pan: cardPayment.cardForm.cardNumber,
                expiryMonth: cardPayment.tokenizedCard.expiryMonth,
                expiryYear: cardPayment.tokenizedCard.expiryYear,
                isDefault: cardPayment.saveCardForNextTime,
              })
            : undefined;

        const sessionLive = hasClientSession();
        const submitAsGuest = !isAuthenticated || !sessionLive;
        const resolvedAddressId = overrideAddressId ?? checkoutContext.selectedAddressId;

        const result = await submitCheckout(
          {
            step,
            checkoutContext: {
              ...checkoutContext,
              isAuthenticated: isAuthenticated && sessionLive,
              selectedAddressId: resolvedAddressId,
              sessionId: submitAsGuest ? ensureSessionId() : null,
            },
            cart: { items, includeCartItemIds: !isBuyNow && pinIncludesCartItemIds },
            // Keep form so checkout email reaches createOrder for guest and logged-in.
            guestForm,
            subtotal,
            payableTotalThb,
            checkoutHook: checkoutMutations,
            storePromotions: (selectedItemsByStore ?? []).flatMap((group) => {
              const lane = storePromotionsByStoreId[group.storeId] ?? [];
              return lane.map((selection) => ({
                storeId: group.storeId,
                code: selection.code.trim(),
                type: selection.type,
                subtotal: group.subtotal,
                shippingFee: shippingByStoreId[group.storeId]?.shippingFee ?? 0,
                lines: toPromotionEstimateCartLines(group.items),
              }));
            }),
            storePromotionsByStoreId,
            platformPromotionsForValidate: platformPromotions.map((promotion) => ({
              code: promotion.code,
              type: promotion.type,
              discountAmount: promotion.discountAmount,
            })),
            cardToken: finalCardToken,
            cardSecurityCodeCipher: finalCardSecurityCodeCipher,
            savedPaymentMethodId: finalSavedPaymentMethodId,
            saveCard,
          },
          submitGuardRef.current,
        );

        const checkedOutItemIds = items.map((item) => item.id);
        setPendingCheckout({
          paymentId: result.paymentId,
          orderId: result.orderId,
          orderNumber: result.orderNumber,
        });
        // Buy-now: keep session payload until checkout unmounts (CheckoutPageReset)
        // so the summary does not flash the account cart before navigation.
        if (!isBuyNow) {
          await reconcilePinnedCart();
          pruneDeselectedIds(checkedOutItemIds);
          await refetch();
        }

        // Replace checkout so Back cannot open it again after payment has started.
        router.replace(result.redirectPath);
        // Keep UI locked until unmount/reset so a slow navigation cannot double-submit.
        return true;
      } catch (error) {
        if (error instanceof SavedCardCvvCancelledError) {
          return false;
        }

        if (error instanceof SaveNewCardBeforePayError) {
          showSaveNewCardBeforePayToast();
          return false;
        }

        if (
          error instanceof SubmitCheckoutError &&
          (error.code === 'cart_stale' || error.code === 'price_changed')
        ) {
          await refetch();
        }

        if (
          error instanceof SubmitCheckoutError &&
          error.code === 'address_not_found' &&
          addressSubmitContext?.refetchAddresses
        ) {
          await addressSubmitContext.refetchAddresses();
        }

        let message =
          error instanceof SubmitCheckoutError
            ? error.message
            : getErrorMessage(error, 'ไม่สามารถดำเนินการชำระเงินได้');

        if (error instanceof SubmitCheckoutError && error.code === 'promotion_invalid') {
          const removed = clearRejectedCheckoutPromotion(error.promotion, {
            removePlatformPromotion,
            removeStorePromotion,
          });
          if (removed) {
            message = `${message} ระบบนำคูปองนี้ออกแล้ว กรุณากดชำระเงินอีกครั้ง`;
          }
        }

        setSubmitError(message);
        if (error instanceof SubmitCheckoutError && error.code === 'price_changed') {
          toast.warning(message);
        } else {
          toast.error(message);
        }
        return false;
      }
    },
    [
      addressSubmitContext,
      checkoutContext,
      checkoutMutations,
      guestForm,
      isAuthenticated,
      isBuyNow,
      items,
      pinIncludesCartItemIds,
      reconcilePinnedCart,
      paymentMethod,
      pruneDeselectedIds,
      refetch,
      router,
      step,
      subtotal,
      payableTotalThb,
      selectedItemsByStore,
      removePlatformPromotion,
      removeStorePromotion,
      shippingByStoreId,
      storePromotionsByStoreId,
    ],
  );

  const confirmLiveCheckoutPrices = useCallback(async (): Promise<boolean> => {
    // Hold the submit lock across the await so a second click cannot create
    // an order at the price still on screen. Do not set isSubmitting here —
    // that freezes the summary on the stale total (iss-0080).
    if (submittingRef.current || isSubmitting) {
      return false;
    }
    submittingRef.current = true;
    try {
      const refreshed = await refreshCheckoutPrices();
      if (!refreshed) {
        setSubmitError(CHECKOUT_PRICE_REFRESH_FAILED_MESSAGE);
        toast.error(CHECKOUT_PRICE_REFRESH_FAILED_MESSAGE);
        submittingRef.current = false;
        return false;
      }
      if (refreshed.priceChanged) {
        setSubmitError(CHECKOUT_PRICE_CHANGED_MESSAGE);
        toast.warning(CHECKOUT_PRICE_CHANGED_MESSAGE);
        submittingRef.current = false;
        return false;
      }
      submittingRef.current = false;
      return true;
    } catch {
      setSubmitError(CHECKOUT_PRICE_REFRESH_FAILED_MESSAGE);
      toast.error(CHECKOUT_PRICE_REFRESH_FAILED_MESSAGE);
      submittingRef.current = false;
      return false;
    }
  }, [isSubmitting, refreshCheckoutPrices]);

  const handleSubmit = useCallback(async () => {
    if (submittingRef.current || isSubmitting) {
      return;
    }

    setSubmitError(null);

    if (!canSubmit) {
      if (isAuthErrorMode) {
        toast.error('ไม่สามารถโหลดที่อยู่ได้ กรุณาลองอีกครั้ง');
      }
      return;
    }

    if (
      shouldRedirectCheckoutToLogin({
        isAuthenticated,
        hasCachedCustomer: Boolean(customer),
        addressCount,
        selectedAddressId,
      })
    ) {
      router.push(checkoutLoginRedirectUrl());
      return;
    }

    if (isAuthInlineMode) {
      if (!guestForm) {
        toast.error('กรุณากรอกข้อมูลการจัดส่ง');
        return;
      }

      if (!addressSubmitContext) {
        toast.error('ไม่สามารถโหลดที่อยู่ได้ กรุณาลองอีกครั้ง');
        return;
      }

      const validation = validateAuthInlineShippingForm(guestForm);
      if (!validation.valid) {
        addressSubmitContext.setShowFieldErrors(true);
        addressSubmitContext.setFieldErrors(validation.errors);
        toast.error('กรุณากรอกข้อมูลการจัดส่งให้ครบถ้วน');
        return;
      }

      if (!(await confirmLiveCheckoutPrices())) {
        return;
      }

      if (!beginSubmitting()) {
        return;
      }

      if (!addressSubmitContext.saveAddressChecked) {
        try {
          const ok = await executeSubmit(null);
          if (!ok) {
            endSubmitting();
          }
        } catch {
          endSubmitting();
        }
        return;
      }

      const createAddress = addressSubmitContext.createAddress;
      try {
        const created = await createAddress(
          mapGuestFormToCreateAddressInput(guestForm, {
            isDefault: addressSubmitContext.saveAddressChecked,
          }),
        );

        if (!created?.id) {
          toast.error('ไม่สามารถบันทึกที่อยู่ได้');
          endSubmitting();
          return;
        }

        addressSubmitContext.setAddress(created.id);
        setAddress(created.id);

        const ok = await executeSubmit(created.id);
        if (!ok) {
          endSubmitting();
        }
      } catch (error) {
        toast.error(getErrorMessage(error, 'ไม่สามารถบันทึกที่อยู่ได้'));
        endSubmitting();
      }
      return;
    }

    if (isAuthSummaryMode && !selectedAddressId) {
      toast.error('กรุณาเลือกที่อยู่จัดส่ง');
      return;
    }

    if (isAuthSummaryMode && guestForm) {
      const emailErrors = validateOptionalCheckoutEmail(guestForm.email);
      if (Object.keys(emailErrors).length > 0) {
        addressSubmitContext?.setShowFieldErrors(true);
        addressSubmitContext?.setFieldErrors(emailErrors);
        toast.error('กรุณากรอกข้อมูลการจัดส่งให้ครบถ้วน');
        return;
      }
    }

    if (isGuestCheckout || !isAuthenticated) {
      if (!guestForm) {
        toast.error('กรุณากรอกข้อมูลการจัดส่ง');
        return;
      }

      const validation = validateGuestCheckoutForm(guestForm);
      if (!validation.valid) {
        addressSubmitContext?.setShowFieldErrors(true);
        addressSubmitContext?.setFieldErrors(validation.errors);
        toast.error('กรุณากรอกข้อมูลการจัดส่งให้ครบถ้วน');
        return;
      }
    }

    if (!(await confirmLiveCheckoutPrices())) {
      return;
    }

    if (!beginSubmitting()) {
      return;
    }

    try {
      const ok = await executeSubmit();
      if (!ok) {
        endSubmitting();
      }
    } catch {
      endSubmitting();
    }
  }, [
    addressCount,
    addressSubmitContext,
    beginSubmitting,
    confirmLiveCheckoutPrices,
    canSubmit,
    customer,
    endSubmitting,
    executeSubmit,
    guestForm,
    isAuthenticated,
    isAuthErrorMode,
    router,
    isAuthInlineMode,
    isAuthSummaryMode,
    isGuestCheckout,
    isSubmitting,
    selectedAddressId,
    setAddress,
  ]);

  return {
    handleSubmit,
    isSubmitting,
    canSubmit,
    step,
    submitError,
  };
}

function clearRejectedCheckoutPromotion(
  promotion: { code: string; storeId?: string } | undefined,
  setters: {
    removePlatformPromotion: (code: string) => void;
    removeStorePromotion: (storeId: string, code: string) => void;
  },
): boolean {
  if (!promotion?.code) return false;

  if (promotion.storeId) {
    setters.removeStorePromotion(promotion.storeId, promotion.code);
    return true;
  }

  setters.removePlatformPromotion(promotion.code);
  return true;
}

export async function applyCheckoutPromotionCode({
  code,
  subtotal,
  orderMerchandiseSubtotal,
  storePromotionsByStoreId,
  shippingFee,
  lines,
  guestPhone,
  promotions,
  appliedPromotions = [],
  validatePromotion,
  addPlatformPromotion,
}: {
  code: string;
  subtotal: number;
  /** Full order merchandise — used with store lane to derive MS-031 validate subtotal. */
  orderMerchandiseSubtotal?: number;
  storePromotionsByStoreId?: import('@/lib/checkout/promotionStackBasis').StorePromotionLaneState;
  shippingFee?: number | null;
  lines?: import('@/lib/checkout/storePromotionUtils').PromotionEstimateCartLine[];
  promotions?: Array<{
    code: string;
    conditions?: string | null;
    type?: string | null;
    discountValue?: number | null;
    maxDiscountAmount?: number | null;
  }>;
  appliedPromotions?: ReadonlyArray<{
    code: string;
    type?: string | null;
    discountAmount?: number;
  }>;
  validatePromotion: ReturnType<typeof useCheckoutMutations>['validatePromotion'];
  addPlatformPromotion: (
    promotion: import('@/lib/checkout/appliedPromotionTypes').AppliedPlatformPromotion,
  ) => void;
  guestPhone?: string | null;
}): Promise<void> {
  const normalizedInputCode = code.trim().toUpperCase();
  const catalogMatch = promotions?.find(
    (promotion) => promotion.code.toUpperCase() === normalizedInputCode,
  );
  if (catalogMatch) {
    const catalogKind = promotionKindFromType(catalogMatch.type);
    if (laneHasPromotionKind(appliedPromotions, catalogKind)) {
      throw new PromotionValidationError(promotionKindLimitMessage(catalogMatch.type));
    }
  }

  let validateMerchandiseSubtotal = subtotal;
  if (orderMerchandiseSubtotal != null && storePromotionsByStoreId != null) {
    validateMerchandiseSubtotal = validateSubtotalForPlatformPromotion(
      catalogMatch?.type ?? null,
      orderMerchandiseSubtotal,
      storePromotionsByStoreId,
      appliedPromotions.map((promotion) => ({
        type: promotion.type,
        discountAmount: promotion.discountAmount,
      })),
    );
  }

  const validation = await validateCheckoutPromotionCode({
    code,
    subtotal: validateMerchandiseSubtotal,
    shippingFee,
    lines,
    guestPhone,
    validatePromotion,
  });

  const matched =
    catalogMatch ??
    promotions?.find((promotion) => promotion.code.toUpperCase() === validation.code.toUpperCase());
  const promoType = matched?.type ?? validation.type;
  const kind = promotionKindFromType(promoType);
  if (laneHasPromotionKind(appliedPromotions, kind)) {
    throw new PromotionValidationError(promotionKindLimitMessage(promoType));
  }
  const productId = matched
    ? (parseStorePromotionConditions(matched.conditions).productId ?? null)
    : null;

  addPlatformPromotion({
    code: validation.code,
    name: validation.name,
    discountAmount: validation.discountAmount,
    type: promoType ?? null,
    discountValue: matched?.discountValue ?? null,
    maxDiscountAmount: matched?.maxDiscountAmount ?? null,
    freeUnits: validation.freeUnits ?? null,
    productId,
  });
}

export function getPromotionApplyErrorMessage(error: unknown): string {
  if (error instanceof SoftPromotionIneligibilityError) {
    return error.message;
  }

  if (error instanceof PromotionValidationError) {
    return error.message;
  }

  const storeMismatch = promotionStoreMismatchMessage(error);
  if (storeMismatch) return storeMismatch;

  const minPurchase = promotionMinPurchaseMessage(error);
  if (minPurchase) return minPurchase;

  return getErrorMessage(error, 'โค้ดส่วนลดไม่ถูกต้องหรือหมดอายุแล้ว');
}

export function getPromotionStackErrorMessage(error: unknown): string {
  const message = getPromotionApplyErrorMessage(error);
  const code = extractPromotionCode(error);
  return code ? `${code}: ${message}` : message;
}
