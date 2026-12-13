import { CombinedGraphQLErrors } from '@apollo/client/errors';
import type { PromotionValidation } from '@/lib/hooks/useCheckout';
import type {
  ValidatePromotionInput,
  ValidatePromotionLineInput,
} from '@/lib/graphql/generated/graphql';
import {
  mapSoftIneligibilityReason,
  type SoftCustomerReason,
  type PromotionEstimateCartLine,
} from '@/lib/checkout/storePromotionUtils';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { ERROR_CODES } from '@/lib/errors/errorCodes';
import { extractErrorCode, getErrorMessageByCode } from '@/lib/errors/getErrorMessage';
import { isValidThaiPhoneNumber, normalizeThaiPhoneNumber } from '@/lib/helpers/phone';

export class PromotionValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PromotionValidationError';
  }
}

/** Soft eligibility from validatePromotion — not an invalid-code hard failure. */
export class SoftPromotionIneligibilityError extends Error {
  constructor(
    message: string,
    public readonly customerReason: SoftCustomerReason,
    public readonly ineligibilityReason: string,
    public readonly validation: PromotionValidation,
  ) {
    super(message);
    this.name = 'SoftPromotionIneligibilityError';
  }
}

export type ValidateCheckoutPromotionParams = {
  code: string;
  subtotal: number;
  storeId?: string | null;
  /** Shipping fee base for shipping-type promo preview/confirm. */
  shippingFee?: number | null;
  /** Cart lines for accurate BxGy preview (Design Doc validatePromotion contract). */
  lines?: PromotionEstimateCartLine[] | ValidatePromotionLineInput[];
  /** Guest contact phone for usagePerCustomer preview (omit when logged in). */
  guestPhone?: string | null;
  validatePromotion: (input: ValidatePromotionInput) => Promise<PromotionValidation | undefined>;
};

/** Normalize guest contact phone for validatePromotion when checkout is guest. */
export function guestPhoneForPromotionValidation(
  isAuthenticated: boolean,
  contactPhone: string | undefined | null,
): string | undefined {
  if (isAuthenticated) {
    return undefined;
  }
  const normalized = normalizeThaiPhoneNumber((contactPhone ?? '').trim());
  if (!isValidThaiPhoneNumber(normalized)) {
    return undefined;
  }
  return normalized;
}

/** Hard createOrder eligibility / structural codes (Candidate-001) → order error UX. */
export const CREATE_ORDER_HARD_ELIGIBILITY_CODES = [
  'GUEST',
  'ORDER_HISTORY',
  'ACCOUNT_AGE',
  'MISSING_LINES',
  'INVALID_PROMOTION',
  'PROMOTION_EXPIRED',
  'PROMOTION_NOT_STARTED',
  'PROMOTION_LIMIT',
  'PROMOTION_CUSTOMER_LIMIT',
  'PROMOTION_STORE',
  'PROMOTION_SCOPE',
  'PROMOTION_STACK_LIMIT',
  'PROMOTION_MIN_PURCHASE',
] as const;

/**
 * INSUFFICIENT_QTY is preview-only on createOrder (apply = skip promo).
 * Never treat as order-failure when order succeeds with that BxGy omitted.
 */
export function isCreateOrderHardEligibilityCode(code: string | null | undefined): boolean {
  if (!code) return false;
  if (code === 'INSUFFICIENT_QTY') return false;
  return (CREATE_ORDER_HARD_ELIGIBILITY_CODES as readonly string[]).includes(code);
}

/** Extract machine-readable promotion error code from Apollo / Nest GraphQL errors. */
export function extractPromotionErrorCode(error: unknown): string | null {
  const code = extractErrorCode(error);
  if (!code) return null;

  if (code === 'INSUFFICIENT_QTY') return code;
  if ((CREATE_ORDER_HARD_ELIGIBILITY_CODES as readonly string[]).includes(code)) {
    return code;
  }

  // createOrder may surface other structural codes (e.g. suspended store) — return them.
  return code;
}

function promotionErrorDetails(error: unknown): {
  storeName?: unknown;
  shortfall?: unknown;
} | null {
  if (!error || typeof error !== 'object') return null;

  const record = error as {
    extensions?: { details?: { storeName?: unknown; shortfall?: unknown } };
    graphQLErrors?: Array<{
      extensions?: { details?: { storeName?: unknown; shortfall?: unknown } };
    }>;
    errors?: Array<{ extensions?: { details?: { storeName?: unknown; shortfall?: unknown } } }>;
  };

  const direct = record.extensions?.details;
  if (direct) return direct;

  const graphErrors = [
    ...(record.graphQLErrors ?? []),
    ...(record.errors ?? []),
    ...(CombinedGraphQLErrors.is(error) ? error.errors : []),
  ];
  for (const graphError of graphErrors) {
    if (graphError.extensions?.details) return graphError.extensions.details;
  }

  return null;
}

/** Shopper copy when a code belongs to a different store than the checkout lane. */
export function promotionStoreMismatchMessage(error: unknown): string | null {
  if (extractPromotionErrorCode(error) !== 'PROMOTION_STORE') return null;

  const storeName = promotionErrorDetails(error)?.storeName;
  if (typeof storeName === 'string' && storeName.trim()) {
    return `โค้ดนี้ใช้ได้เฉพาะร้าน ${storeName.trim()}`;
  }

  return 'โค้ดนี้ใช้กับร้านนี้ไม่ได้';
}

function formatShortfallBaht(value: number): string {
  return `฿${value.toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Shopper copy when the cart is below the coupon minimum. */
export function promotionMinPurchaseMessage(error: unknown): string | null {
  if (extractPromotionErrorCode(error) !== 'PROMOTION_MIN_PURCHASE') return null;

  const shortfall = Number(promotionErrorDetails(error)?.shortfall);
  if (Number.isFinite(shortfall) && shortfall > 0) {
    return `ไม่สามารถใช้โค้ดส่วนลดนี้ได้ เนื่องจากยอดสินค้ายังไม่ถึงขั้นต่ำ ขาดอีก ${formatShortfallBaht(shortfall)}`;
  }

  return 'ไม่สามารถใช้โค้ดส่วนลดนี้ได้ เนื่องจากยอดสินค้ายังไม่ถึงขั้นต่ำ';
}

/** Prefer a specific coupon reason over the generic invalid-or-expired copy. */
export function typedCouponErrorMessage(error: unknown, fallback: string): string {
  return promotionStoreMismatchMessage(error) ?? promotionMinPurchaseMessage(error) ?? fallback;
}

export function toValidatePromotionLines(
  lines: PromotionEstimateCartLine[] | ValidatePromotionLineInput[] | undefined,
  storeId?: string | null,
): ValidatePromotionLineInput[] | undefined {
  if (!lines?.length) return undefined;

  return lines.map((line) => ({
    productId: line.productId,
    quantity: line.quantity,
    unitPrice: line.unitPrice,
    variantId: 'variantId' in line ? (line.variantId ?? undefined) : undefined,
    storeId: 'storeId' in line && line.storeId != null ? line.storeId : (storeId ?? undefined),
  }));
}

export async function validateCheckoutPromotionCode({
  code,
  subtotal,
  storeId,
  shippingFee,
  lines,
  guestPhone,
  validatePromotion,
}: ValidateCheckoutPromotionParams): Promise<PromotionValidation> {
  const trimmedCode = code.trim();

  if (!trimmedCode) {
    throw new PromotionValidationError('กรุณากรอกโค้ดส่วนลด');
  }

  const mappedLines = toValidatePromotionLines(lines, storeId);
  const resolvedShippingFee =
    shippingFee != null && Number.isFinite(shippingFee) ? shippingFee : undefined;

  const resolvedGuestPhone = guestPhone?.trim()
    ? normalizeThaiPhoneNumber(guestPhone.trim())
    : undefined;

  const result = await validatePromotion({
    code: trimmedCode,
    subtotal,
    ...(storeId ? { storeId } : {}),
    ...(resolvedShippingFee != null ? { shippingFee: resolvedShippingFee } : {}),
    ...(mappedLines ? { lines: mappedLines } : {}),
    ...(resolvedGuestPhone && isValidThaiPhoneNumber(resolvedGuestPhone)
      ? { guestPhone: resolvedGuestPhone }
      : {}),
  });

  if (!result?.code) {
    throw new PromotionValidationError('โค้ดส่วนลดไม่ถูกต้องหรือหมดอายุแล้ว');
  }

  const softReason = result.ineligibilityReason?.trim();
  if (softReason) {
    const customerReason = mapSoftIneligibilityReason(softReason);
    throw new SoftPromotionIneligibilityError(
      getSoftIneligibilityMessage(customerReason, softReason),
      customerReason,
      softReason,
      result,
    );
  }

  return result;
}

function getSoftIneligibilityMessage(
  reason: SoftCustomerReason,
  ineligibilityReason?: string,
): string {
  if (ineligibilityReason === 'PROMOTION_CUSTOMER_LIMIT') {
    return getErrorMessageByCode(
      ERROR_CODES.PROMOTION_CUSTOMER_LIMIT,
      'คุณใช้โค้ดส่วนลดนี้ครบจำนวนครั้งแล้ว',
    );
  }

  switch (reason) {
    case 'GUEST_REQUIRED':
      return 'โปรโมชันนี้สำหรับสมาชิกเท่านั้น กรุณาเข้าสู่ระบบหรือสมัครสมาชิก';
    case 'NOT_NEW_CUSTOMER':
      return 'โปรโมชันนี้สำหรับลูกค้าใหม่เท่านั้น';
    case 'BXGY_QTY':
      return 'เพิ่มสินค้าในโปรให้ครบเงื่อนไขซื้อแถม';
    case 'MIN_PURCHASE':
    case 'UNKNOWN':
    default:
      return 'ยังใช้โปรโมชันนี้ไม่ได้ในขณะนี้';
  }
}
