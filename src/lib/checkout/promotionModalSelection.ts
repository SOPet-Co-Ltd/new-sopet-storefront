import { isShippingPromotionType } from '@/lib/checkout/storePromotionUtils';

export function normalizePromotionCodeKey(code: string): string {
  return code.trim().toUpperCase();
}

export function initialSelectedPromotionCodes(
  applied: ReadonlyArray<{ code: string } | null | undefined>,
): Set<string> {
  const codes = new Set<string>();
  for (const promotion of applied) {
    if (!promotion?.code?.trim()) continue;
    codes.add(normalizePromotionCodeKey(promotion.code));
  }
  return codes;
}

export function togglePromotionCodeInSet(codes: Set<string>, code: string): Set<string> {
  const key = normalizePromotionCodeKey(code);
  const next = new Set(codes);
  if (next.has(key)) {
    next.delete(key);
  } else {
    next.add(key);
  }
  return next;
}

export function isPromotionCodeSelected(codes: Set<string>, code: string): boolean {
  return codes.has(normalizePromotionCodeKey(code));
}

export type PromotionKindBucket = 'product' | 'shipping';

export function promotionKindFromType(type: string | null | undefined): PromotionKindBucket {
  return isShippingPromotionType(type) ? 'shipping' : 'product';
}

export const PROMOTION_KIND_LIMIT_MESSAGES: Record<PromotionKindBucket, string> = {
  product: 'ใช้ส่วนลดสินค้าได้ 1 โค้ด กรุณายกเลิกโค้ดเดิมก่อน',
  shipping: 'ใช้ส่วนลดค่าส่งได้ 1 โค้ด กรุณายกเลิกโค้ดเดิมก่อน',
};

export type PromotionKindLookup = Map<string, { type?: string | null }>;

export function buildPromotionKindLookup(
  promotions: ReadonlyArray<{ code: string; type?: string | null }>,
): PromotionKindLookup {
  const map: PromotionKindLookup = new Map();
  for (const promotion of promotions) {
    map.set(normalizePromotionCodeKey(promotion.code), promotion);
  }
  return map;
}

export function laneHasPromotionKind(
  applied: ReadonlyArray<{ type?: string | null } | null | undefined>,
  kind: PromotionKindBucket,
): boolean {
  return applied.some((promotion) => promotion && promotionKindFromType(promotion.type) === kind);
}

export function isPromotionCheckboxDisabledByKind(params: {
  selectedCodes: Set<string>;
  promotionCode: string;
  promotionType: string | null | undefined;
  promotionsByCode: PromotionKindLookup;
}): boolean {
  const key = normalizePromotionCodeKey(params.promotionCode);
  if (params.selectedCodes.has(key)) {
    return false;
  }

  const kind = promotionKindFromType(params.promotionType);
  for (const selectedCode of params.selectedCodes) {
    const selectedPromotion = params.promotionsByCode.get(selectedCode);
    if (!selectedPromotion) {
      continue;
    }
    if (promotionKindFromType(selectedPromotion.type) === kind) {
      return true;
    }
  }
  return false;
}

export function promotionKindLimitMessage(type: string | null | undefined): string {
  return PROMOTION_KIND_LIMIT_MESSAGES[promotionKindFromType(type)];
}

/** Returns null when another promo of the same kind is already selected. */
export function trySelectPromotionCodeInSet(
  codes: Set<string>,
  code: string,
  promotionType: string | null | undefined,
  promotionsByCode: PromotionKindLookup,
): Set<string> | null {
  if (
    isPromotionCheckboxDisabledByKind({
      selectedCodes: codes,
      promotionCode: code,
      promotionType,
      promotionsByCode,
    })
  ) {
    return null;
  }
  return togglePromotionCodeInSet(codes, code);
}
