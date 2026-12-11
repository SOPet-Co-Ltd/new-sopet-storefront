import {
  guestPhoneForPromotionValidation,
  validateCheckoutPromotionCode,
} from '@/lib/checkout/validateCheckoutPromotion';
import { normalizePromotionCodeKey } from '@/lib/checkout/promotionModalSelection';
import {
  parseStorePromotionConditions,
  type StorePromotion,
} from '@/lib/checkout/storePromotionUtils';
import type { PromotionEstimateCartLine } from '@/lib/checkout/storePromotionUtils';
import type { useCheckout } from '@/lib/hooks/useCheckout';

export type AppliedPromotionFromValidation = {
  code: string;
  name: string;
  discountAmount: number;
  type?: string | null;
  discountValue?: number | null;
  maxDiscountAmount?: number | null;
  freeUnits?: number | null;
  productId?: string | null;
};

type BuildAppliedPromotionsParams = {
  selectedCodes: Set<string>;
  /** Preserve list order from catalog + manual codes as they appear in `orderedCodes`. */
  orderedCodes: string[];
  allPromotions: StorePromotion[];
  subtotal: number;
  storeId?: string | null;
  shippingFee?: number;
  lines?: PromotionEstimateCartLine[];
  isAuthenticated: boolean;
  guestContactPhone?: string | null;
  validatePromotion: ReturnType<typeof useCheckout>['validatePromotion'];
};

export async function buildAppliedPromotionsFromCodes({
  selectedCodes,
  orderedCodes,
  allPromotions,
  subtotal,
  storeId,
  shippingFee,
  lines,
  isAuthenticated,
  guestContactPhone,
  validatePromotion,
}: BuildAppliedPromotionsParams): Promise<AppliedPromotionFromValidation[]> {
  const guestPhone = guestPhoneForPromotionValidation(isAuthenticated, guestContactPhone);
  const results: AppliedPromotionFromValidation[] = [];

  const codesToValidate = orderedCodes.filter((code) =>
    selectedCodes.has(normalizePromotionCodeKey(code)),
  );

  for (const code of codesToValidate) {
    const result = await validateCheckoutPromotionCode({
      code,
      subtotal,
      storeId: storeId ?? undefined,
      shippingFee,
      lines,
      guestPhone,
      validatePromotion,
    });

    const matched = allPromotions.find(
      (promotion) => promotion.code.toUpperCase() === result.code.toUpperCase(),
    );
    const productId = matched
      ? (parseStorePromotionConditions(matched.conditions).productId ?? null)
      : null;

    results.push({
      code: result.code,
      name: result.name,
      discountAmount: result.discountAmount,
      type: matched?.type ?? result.type ?? null,
      discountValue: matched?.discountValue ?? null,
      maxDiscountAmount: matched?.maxDiscountAmount ?? null,
      freeUnits: result.freeUnits ?? null,
      productId,
    });
  }

  return results;
}
