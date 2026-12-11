import {
  toCreateOrderInput,
  validateOptionalCheckoutEmail,
  type CreateOrderCheckoutContext,
  type GuestCheckoutFormState,
} from '@/lib/checkout/guestCheckoutValidation';
import { saveGuestCheckoutRemember } from '@/lib/checkout/guestCheckoutRemember';
import {
  mapCheckoutPaymentMethodForApi,
  isNonOmiseApiPaymentMethod,
} from '@/lib/checkout/checkoutPaymentMethod';
import { persistGuestPayToken } from '@/lib/payment/guestPayToken';
import {
  isOmiseWalletApiPaymentMethod,
  resolveOmiseWalletPlatformType,
} from '@/lib/payment/walletDevice';
import {
  extractPromotionErrorCode,
  isCreateOrderHardEligibilityCode,
  PromotionValidationError,
  SoftPromotionIneligibilityError,
  validateCheckoutPromotionCode,
} from '@/lib/checkout/validateCheckoutPromotion';
import {
  toPromotionEstimateCartLines,
  type PromotionEstimateCartLine,
} from '@/lib/checkout/storePromotionUtils';
import {
  validateSubtotalForPlatformPromotion,
  validateSubtotalForStorePromotion,
  type StorePromotionLaneState,
} from '@/lib/checkout/promotionStackBasis';
import type { UseCheckoutResult } from '@/lib/hooks/useCheckout';
import type { CheckoutStep } from '@/lib/providers/CheckoutProvider';
import {
  ORDER_CONTAINS_SUSPENDED_STORE_ERROR_CODE,
  STORE_SUSPENSION_HOLD_COPY,
} from '@/lib/constants/storeSuspensionHoldCopy';
import { ERROR_CODES } from '@/lib/errors/errorCodes';
import {
  extractErrorCode,
  getErrorMessage,
  getErrorMessageByCode,
} from '@/lib/errors/getErrorMessage';
import { mapCheckoutSuspendedStoreError } from '@/lib/store-suspension/mapSuspensionErrors';
import type { SaveCardOnPaymentInput } from '@/lib/payment/saveCard';
import type { CreatePaymentInput } from '@/lib/graphql/generated/graphql';

export type SubmitCheckoutErrorCode =
  | 'invalid_step'
  | 'promotion_invalid'
  | 'order_failed'
  | 'payment_failed'
  | 'cart_stale'
  | 'price_changed'
  | 'address_not_found';

export class SubmitCheckoutError extends Error {
  constructor(
    message: string,
    public readonly code: SubmitCheckoutErrorCode,
    /** Applied code that failed pre-check, so checkout can remove it and explain why. */
    public readonly promotion?: { code: string; storeId?: string },
  ) {
    super(message);
    this.name = 'SubmitCheckoutError';
  }
}

const CART_LINE_SYNC_ERROR_CODES = new Set<string>([
  ERROR_CODES.CART_ITEMS_STALE,
  ERROR_CODES.CART_ITEMS_MISMATCH,
]);

function throwIfCheckoutQuoteInvalid(error: unknown): void {
  const code = extractErrorCode(error);
  if (code && CART_LINE_SYNC_ERROR_CODES.has(code)) {
    throw new SubmitCheckoutError(getErrorMessageByCode(code), 'cart_stale');
  }
  if (code === ERROR_CODES.PRICE_CHANGED) {
    throw new SubmitCheckoutError(getErrorMessageByCode(code), 'price_changed');
  }
}

export type SubmitCheckoutParams = {
  step: CheckoutStep;
  checkoutContext: CreateOrderCheckoutContext;
  cart: Parameters<typeof toCreateOrderInput>[1];
  guestForm: GuestCheckoutFormState | null;
  subtotal: number;
  /** Checkout summary payable total (THB) — used to block ฿0 online payment before createOrder. */
  payableTotalThb: number;
  checkoutHook: Pick<UseCheckoutResult, 'validatePromotion' | 'createOrder' | 'createPayment'>;
  /** Store-lane coupons to re-check before createOrder. Platform uses checkoutContext.platformPromotionCodes. */
  storePromotions?: Array<{
    storeId: string;
    code: string;
    type?: string | null;
    subtotal: number;
    shippingFee?: number;
    lines?: PromotionEstimateCartLine[];
  }>;
  storePromotionsByStoreId?: StorePromotionLaneState;
  platformPromotionsForValidate?: Array<{
    code: string;
    type?: string | null;
    discountAmount?: number;
  }>;
  cardToken?: string | null;
  /** RSA-encrypted CVV for the card token or saved card; sent with createPayment only, never persisted. */
  cardSecurityCodeCipher?: string | null;
  savedPaymentMethodId?: string | null;
  /**
   * Save-card metadata for Beam CIT: server saves only after the charge is paid.
   * Do not call addPaymentMethod before createPayment when this is set.
   */
  saveCard?: SaveCardOnPaymentInput | null;
};

/** Alias for createPayment variables (includes optional saveCard from schema). */
export type CreatePaymentSubmitInput = CreatePaymentInput;

export type SubmitCheckoutResult = {
  redirectPath: string;
  paymentId: string;
  orderId: string;
  orderNumber: string | null;
};

export type SubmitCheckoutGuard = {
  inFlight: Promise<SubmitCheckoutResult> | null;
  lastKey: string | null;
};

export function createSubmitCheckoutGuard(): SubmitCheckoutGuard {
  return {
    inFlight: null,
    lastKey: null,
  };
}

function buildSubmitKey(params: SubmitCheckoutParams): string {
  return JSON.stringify({
    step: params.step,
    platformPromotionCodes: params.checkoutContext.platformPromotionCodes,
    paymentMethod: params.checkoutContext.paymentMethod,
    itemCount: params.cart.items.length,
    subtotal: params.subtotal,
  });
}

function resolvePaymentRedirectId(paymentId: string | undefined, orderId: string): string {
  // Prefer payment.id for /payment/[id]; payment page also supports orderId lookup.
  return paymentId ?? orderId;
}

async function assertAppliedPromotionEligible(params: {
  code: string;
  subtotal: number;
  storeId?: string;
  shippingFee?: number;
  lines?: PromotionEstimateCartLine[];
  guestPhone?: string | null;
  validatePromotion: SubmitCheckoutParams['checkoutHook']['validatePromotion'];
}): Promise<void> {
  try {
    await validateCheckoutPromotionCode({
      code: params.code,
      subtotal: params.subtotal,
      storeId: params.storeId,
      shippingFee: params.shippingFee,
      lines: params.lines,
      guestPhone: params.guestPhone,
      validatePromotion: params.validatePromotion,
    });
  } catch (error) {
    if (
      error instanceof SoftPromotionIneligibilityError ||
      error instanceof PromotionValidationError
    ) {
      throw new SubmitCheckoutError(error.message, 'promotion_invalid', {
        code: params.code,
        storeId: params.storeId,
      });
    }
    throw error;
  }
}

function rejectZeroPayableOnlineCheckout(
  payableTotalThb: number,
  paymentMethod: CreateOrderCheckoutContext['paymentMethod'],
): void {
  if (Math.round(payableTotalThb * 100) !== 0) {
    return;
  }
  if (paymentMethod) {
    const apiMethod = mapCheckoutPaymentMethodForApi(paymentMethod);
    // COD may be a ฿0 order. Bank transfer still opens a payable instruction page (iss-0091).
    if (apiMethod === 'cod') {
      return;
    }
  }
  throw new SubmitCheckoutError(
    getErrorMessageByCode(ERROR_CODES.ZERO_AMOUNT_NOT_CHARGEABLE, 'ไม่สามารถดำเนินการชำระเงินได้'),
    'order_failed',
  );
}

async function runSubmitCheckout(params: SubmitCheckoutParams): Promise<SubmitCheckoutResult> {
  if (params.step !== 'review') {
    throw new SubmitCheckoutError(
      'คำสั่งซื้อสามารถยืนยันได้เฉพาะขั้นตอนตรวจสอบเท่านั้น',
      'invalid_step',
    );
  }

  const guestPhone = params.guestForm?.contactPhone ?? null;
  const cartLines = toPromotionEstimateCartLines(params.cart.items);
  const storeLaneState = params.storePromotionsByStoreId ?? {};
  const platformLane = params.platformPromotionsForValidate ?? [];

  for (const platformCode of params.checkoutContext.platformPromotionCodes) {
    const trimmed = platformCode.trim();
    if (!trimmed) continue;
    const matched = platformLane.find(
      (promotion) => promotion.code.toUpperCase() === trimmed.toUpperCase(),
    );
    const otherPlatform = platformLane.filter(
      (promotion) => promotion.code.toUpperCase() !== trimmed.toUpperCase(),
    );
    const validateSubtotal = validateSubtotalForPlatformPromotion(
      matched?.type ?? null,
      params.subtotal,
      storeLaneState,
      otherPlatform,
    );
    await assertAppliedPromotionEligible({
      code: trimmed,
      subtotal: validateSubtotal,
      lines: cartLines,
      guestPhone,
      validatePromotion: params.checkoutHook.validatePromotion,
    });
  }

  for (const storePromotion of params.storePromotions ?? []) {
    const code = storePromotion.code.trim();
    if (!code) continue;
    const validateSubtotal = validateSubtotalForStorePromotion(
      storePromotion.storeId,
      storePromotion.type ?? null,
      storePromotion.subtotal,
      storeLaneState,
    );
    await assertAppliedPromotionEligible({
      code,
      subtotal: validateSubtotal,
      storeId: storePromotion.storeId,
      shippingFee: storePromotion.shippingFee,
      lines: storePromotion.lines,
      guestPhone,
      validatePromotion: params.checkoutHook.validatePromotion,
    });
  }

  const emailErrors = validateOptionalCheckoutEmail(params.guestForm?.email);
  if (Object.keys(emailErrors).length > 0) {
    throw new SubmitCheckoutError(emailErrors.email ?? 'รูปแบบอีเมลไม่ถูกต้อง', 'order_failed');
  }

  rejectZeroPayableOnlineCheckout(params.payableTotalThb, params.checkoutContext.paymentMethod);

  const orderInput = toCreateOrderInput(params.guestForm, params.cart, params.checkoutContext);

  let order: Awaited<ReturnType<UseCheckoutResult['createOrder']>>;
  try {
    order = await params.checkoutHook.createOrder(orderInput);
  } catch (error) {
    throwIfCheckoutQuoteInvalid(error);

    const suspendedMessage = mapCheckoutSuspendedStoreError(error);
    if (suspendedMessage) {
      throw new SubmitCheckoutError(suspendedMessage, 'order_failed');
    }

    const code = extractPromotionErrorCode(error);
    if (code === ERROR_CODES.ZERO_AMOUNT_NOT_CHARGEABLE) {
      throw new SubmitCheckoutError(
        getErrorMessage(error, 'ไม่สามารถดำเนินการชำระเงินได้'),
        'order_failed',
      );
    }
    if (code === ORDER_CONTAINS_SUSPENDED_STORE_ERROR_CODE) {
      throw new SubmitCheckoutError(
        STORE_SUSPENSION_HOLD_COPY.checkoutCreateSuspended,
        'order_failed',
      );
    }
    if (code === ERROR_CODES.SAVED_ADDRESS_NOT_FOUND) {
      throw new SubmitCheckoutError(
        getErrorMessage(error, 'ไม่พบที่อยู่ที่บันทึกไว้'),
        'address_not_found',
      );
    }
    // Candidate-001: only hard eligibility / unknown → order_failed.
    // INSUFFICIENT_QTY is apply-skip — retry once without promo codes.
    if (isCreateOrderHardEligibilityCode(code) || code == null) {
      throw new SubmitCheckoutError(
        getErrorMessage(error, 'ไม่สามารถสร้างคำสั่งซื้อได้'),
        'order_failed',
      );
    }

    try {
      order = await params.checkoutHook.createOrder({
        ...orderInput,
        platformPromotionCodes: undefined,
        platformPromotionCode: undefined,
        storePromotionCodes: undefined,
      });
    } catch (retryError) {
      throwIfCheckoutQuoteInvalid(retryError);

      const retrySuspended = mapCheckoutSuspendedStoreError(retryError);
      if (retrySuspended) {
        throw new SubmitCheckoutError(retrySuspended, 'order_failed');
      }
      const retryCode = extractPromotionErrorCode(retryError);
      if (retryCode === ERROR_CODES.SAVED_ADDRESS_NOT_FOUND) {
        throw new SubmitCheckoutError(
          getErrorMessage(retryError, 'ไม่พบที่อยู่ที่บันทึกไว้'),
          'address_not_found',
        );
      }
      throw new SubmitCheckoutError(
        getErrorMessage(retryError, 'ไม่สามารถสร้างคำสั่งซื้อได้'),
        'order_failed',
      );
    }
  }

  if (!order?.id) {
    throw new SubmitCheckoutError('ไม่สามารถสร้างคำสั่งซื้อได้', 'order_failed');
  }

  // Remember guest contact + shipping for same-browser prefill / login import.
  if (!params.checkoutContext.isAuthenticated && params.guestForm) {
    saveGuestCheckoutRemember(params.guestForm);
  }

  if (order.guestPayToken) {
    persistGuestPayToken({ orderId: order.id, token: order.guestPayToken });
  }

  const apiPaymentMethod = mapCheckoutPaymentMethodForApi(
    params.checkoutContext.paymentMethod ?? order.paymentMethod,
  );

  const walletFields = isOmiseWalletApiPaymentMethod(apiPaymentMethod)
    ? { platformType: resolveOmiseWalletPlatformType() }
    : {};

  const paymentInput: CreatePaymentSubmitInput = {
    orderId: order.id,
    paymentMethod: apiPaymentMethod,
    currency: 'THB' as const,
    ...(order.guestPayToken ? { guestPayToken: order.guestPayToken } : {}),
    ...walletFields,
    ...(isNonOmiseApiPaymentMethod(apiPaymentMethod)
      ? {}
      : params.savedPaymentMethodId
        ? {
            savedPaymentMethodId: params.savedPaymentMethodId,
            ...(params.cardSecurityCodeCipher
              ? { cardSecurityCodeCipher: params.cardSecurityCodeCipher }
              : {}),
          }
        : params.cardToken
          ? {
              cardToken: params.cardToken,
              ...(params.cardSecurityCodeCipher
                ? { cardSecurityCodeCipher: params.cardSecurityCodeCipher }
                : {}),
              ...(params.saveCard ? { saveCard: params.saveCard } : {}),
            }
          : {}),
  };

  let payment: Awaited<ReturnType<UseCheckoutResult['createPayment']>>;
  try {
    payment = await params.checkoutHook.createPayment(paymentInput);
  } catch (error) {
    if (extractErrorCode(error) === ERROR_CODES.ZERO_AMOUNT_NOT_CHARGEABLE) {
      throw new SubmitCheckoutError(
        getErrorMessage(error, 'ไม่สามารถดำเนินการชำระเงินได้'),
        'payment_failed',
      );
    }
    throw error;
  }
  if (!payment?.id) {
    throw new SubmitCheckoutError('ไม่สามารถสร้างรายการชำระเงินได้', 'payment_failed');
  }

  if (order.guestPayToken) {
    persistGuestPayToken({
      orderId: order.id,
      paymentId: payment.id,
      token: order.guestPayToken,
    });
  }

  const redirectId = resolvePaymentRedirectId(payment.id, order.id);

  return {
    redirectPath: `/payment/${redirectId}`,
    paymentId: payment.id,
    orderId: order.id,
    orderNumber: order.orderNumber ?? payment.orderNumber ?? null,
  };
}

export async function submitCheckout(
  params: SubmitCheckoutParams,
  guard: SubmitCheckoutGuard = createSubmitCheckoutGuard(),
): Promise<SubmitCheckoutResult> {
  // Reject any concurrent submit — including different payment/shipping keys —
  // so mid-flight UI changes cannot spawn a second order.
  if (guard.inFlight) {
    return guard.inFlight;
  }

  const submitKey = buildSubmitKey(params);
  const submission = runSubmitCheckout(params);
  guard.inFlight = submission;
  guard.lastKey = submitKey;

  try {
    return await submission;
  } finally {
    guard.inFlight = null;
  }
}
