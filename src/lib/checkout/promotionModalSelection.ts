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
