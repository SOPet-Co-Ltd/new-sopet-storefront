/** Only Beam-vaulted cards can be charged after the Omise→Beam migration. */
export function isBeamSavedPaymentMethod(method: { psp?: string | null }): boolean {
  return method.psp === 'beam';
}

/** Exactly one saved card may be default at a time (ACC-SAVECARD-19 / iss-0067). */
export function applyExclusiveDefaultPaymentMethod<T extends { id: string; isDefault: boolean }>(
  methods: T[],
  defaultId: string,
): T[] {
  return methods.map((method) => ({
    ...method,
    isDefault: method.id === defaultId,
  }));
}
