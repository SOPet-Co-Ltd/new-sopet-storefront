import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SoftPromotionIneligibilityError } from '@/lib/checkout/validateCheckoutPromotion';
import {
  runCheckoutAutoApply,
  type AutoApplyListPromotion,
  type RunCheckoutAutoApplyParams,
} from '@/lib/checkout/runCheckoutAutoApply';
import type { PromotionValidation } from '@/lib/hooks/useCheckout';
import { samplePromotionValidation } from '@/test/mocks/fixtures/checkout';
import * as storePromotionUtils from '@/lib/checkout/storePromotionUtils';

function validation(code: string, discountAmount: number): PromotionValidation {
  return {
    ...samplePromotionValidation,
    code,
    name: `${code} name`,
    discountAmount,
    freeUnits: null,
  };
}

function promo(
  partial: Omit<AutoApplyListPromotion, 'autoApply'> & { autoApply?: boolean },
): AutoApplyListPromotion {
  return {
    autoApply: partial.autoApply ?? true,
    id: partial.id,
    code: partial.code,
    name: partial.name ?? partial.code,
    type: partial.type ?? 'fixed_amount',
    discountValue: partial.discountValue,
    maxDiscountAmount: partial.maxDiscountAmount,
    minPurchaseAmount: partial.minPurchaseAmount,
    priority: partial.priority ?? 0,
    conditions: partial.conditions ?? null,
  };
}

function createSetters() {
  return {
    setPlatformPromotions: vi.fn(),
    setStorePromotion: vi.fn(),
    setStorePromotionsForStore: vi.fn(),
  };
}

function baseParams(
  overrides: Partial<RunCheckoutAutoApplyParams> & {
    validatePromotion: RunCheckoutAutoApplyParams['validatePromotion'];
  },
): RunCheckoutAutoApplyParams {
  const setters = createSetters();
  return {
    platformPromotionCodes: [],
    storePromotionsByStoreId: {},
    storeIds: [],
    platformSubtotal: 500,
    storeSubtotals: {},
    platformPromotions: [],
    setPlatformPromotions: setters.setPlatformPromotions,
    setStorePromotion: setters.setStorePromotion,
    ...overrides,
  };
}

describe('runCheckoutAutoApply', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('snapshots C1: skips prefilled platform/store lanes; fills empty sibling (AC-020)', async () => {
    const validatePromotion = vi.fn(async (input: { code: string }) => {
      if (input.code === 'KEEP_ME') {
        return validation('KEEP_ME', 999);
      }
      if (input.code === 'PLATFORM_WIN') {
        return validation('PLATFORM_WIN', 50);
      }
      if (input.code === 'STORE_B_WIN') {
        return validation('STORE_B_WIN', 40);
      }
      return validation(input.code, 10);
    });

    const setters = createSetters();
    const fetchStorePromotions = vi.fn(async (storeId: string) => {
      if (storeId === 'store-a') {
        return [promo({ id: 'sa', code: 'STORE_A_NEW', priority: 1 })];
      }
      return [promo({ id: 'sb', code: 'STORE_B_WIN', priority: 1 })];
    });

    const result = await runCheckoutAutoApply(
      baseParams({
        platformPromotionCodes: ['KEEP_ME'],
        storePromotionsByStoreId: {
          'store-a': [
            {
              code: 'USER_STORE_A',
              name: 'User pick',
              discountAmount: 20,
            },
          ],
        },
        storeIds: ['store-a', 'store-b'],
        storeSubtotals: { 'store-a': 200, 'store-b': 300 },
        platformPromotions: [promo({ id: 'p', code: 'PLATFORM_WIN', priority: 1 })],
        fetchStorePromotions,
        validatePromotion,
        setPlatformPromotions: setters.setPlatformPromotions,
        setStorePromotion: setters.setStorePromotion,
      }),
    );

    expect(result.settled).toBe(true);
    expect(setters.setPlatformPromotions).not.toHaveBeenCalled();
    expect(setters.setStorePromotion).not.toHaveBeenCalledWith('store-a', expect.anything());
    expect(setters.setStorePromotion).toHaveBeenCalledWith(
      'store-b',
      expect.objectContaining({ code: 'STORE_B_WIN', discountAmount: 40 }),
    );
    // C1: validate must not run for prefilled lanes' candidates that would overwrite
    expect(validatePromotion.mock.calls.map((c) => c[0].code)).not.toContain('KEEP_ME');
    expect(validatePromotion.mock.calls.map((c) => c[0].code)).not.toContain('STORE_A_NEW');
  });

  it('prefetches activeStorePromotions for every cart storeId (prefetch-gap)', async () => {
    const queriedStoreIds: string[] = [];
    const client = {
      query: vi.fn(async ({ variables }: { query: unknown; variables?: { storeId?: string } }) => {
        // Platform prefetch has no storeId; store prefetch must cover all cart stores.
        if (variables?.storeId) {
          queriedStoreIds.push(variables.storeId);
          return { data: { activeStorePromotions: [] } };
        }
        return { data: { activePlatformPromotions: [] } };
      }),
    };

    await runCheckoutAutoApply(
      baseParams({
        storeIds: ['store-a', 'store-b', 'store-c'],
        storeSubtotals: { 'store-a': 1, 'store-b': 1, 'store-c': 1 },
        platformPromotions: [],
        client: client as never,
        validatePromotion: vi.fn(async () => validation('X', 0)),
        ...createSetters(),
      }),
    );

    expect(queriedStoreIds.sort()).toEqual(['store-a', 'store-b', 'store-c']);
    expect(client.query).toHaveBeenCalled();
  });

  it('writes independent dual-lane winners and never calls estimate (AC-012)', async () => {
    const estimateSpy = vi.spyOn(storePromotionUtils, 'estimatePromotionDiscount');
    const setters = createSetters();

    await runCheckoutAutoApply(
      baseParams({
        storeIds: ['store-a', 'store-b'],
        storeSubtotals: { 'store-a': 200, 'store-b': 300 },
        platformPromotions: [
          promo({ id: 'p1', code: 'PLAT_LOW', priority: 0 }),
          promo({ id: 'p2', code: 'PLAT_HIGH', priority: 0 }),
        ],
        fetchStorePromotions: async (storeId) => {
          if (storeId === 'store-a') {
            return [promo({ id: 'a', code: 'STORE_A', priority: 1 })];
          }
          return [promo({ id: 'b', code: 'STORE_B', priority: 1 })];
        },
        validatePromotion: async (input) => {
          const amounts: Record<string, number> = {
            PLAT_LOW: 10,
            PLAT_HIGH: 50,
            STORE_A: 25,
            STORE_B: 35,
          };
          return validation(input.code, amounts[input.code] ?? 0);
        },
        setPlatformPromotions: setters.setPlatformPromotions,
        setStorePromotion: setters.setStorePromotion,
      }),
    );

    expect(setters.setPlatformPromotions).toHaveBeenCalledWith([
      expect.objectContaining({ code: 'PLAT_HIGH', discountAmount: 50 }),
    ]);
    expect(setters.setStorePromotion).toHaveBeenCalledWith(
      'store-a',
      expect.objectContaining({ code: 'STORE_A', discountAmount: 25 }),
    );
    expect(setters.setStorePromotion).toHaveBeenCalledWith(
      'store-b',
      expect.objectContaining({ code: 'STORE_B', discountAmount: 35 }),
    );
    expect(estimateSpy).not.toHaveBeenCalled();
  });

  it('HC-060: does not auto-apply hidden promos omitted from the platform list snapshot', async () => {
    const setters = createSetters();
    const validatePromotion = vi.fn(async (input: { code: string }) => {
      if (input.code === 'HIDDEN_AUTO') {
        return validation('HIDDEN_AUTO', 99);
      }
      return validation(input.code, 40);
    });

    const result = await runCheckoutAutoApply(
      baseParams({
        platformPromotions: [promo({ id: 'vis', code: 'VISIBLE_AUTO', priority: 1 })],
        fetchStorePromotions: async () => [],
        validatePromotion,
        setPlatformPromotions: setters.setPlatformPromotions,
        setStorePromotion: setters.setStorePromotion,
      }),
    );

    expect(result.appliedPlatformCode).toBe('VISIBLE_AUTO');
    expect(validatePromotion).not.toHaveBeenCalledWith(
      expect.objectContaining({ code: 'HIDDEN_AUTO' }),
    );
  });

  it('soft-skips validate failures and zero autoApply candidates without throwing', async () => {
    const setters = createSetters();

    const result = await runCheckoutAutoApply(
      baseParams({
        storeIds: ['store-a'],
        storeSubtotals: { 'store-a': 100 },
        platformPromotions: [
          promo({ id: 'soft', code: 'SOFT', priority: 0 }),
          promo({ id: 'ok', code: 'OK', priority: 0 }),
          promo({ id: 'manual', code: 'MANUAL', autoApply: false }),
        ],
        fetchStorePromotions: async () => [promo({ id: 'none', code: 'NONE', autoApply: false })],
        validatePromotion: async (input) => {
          if (input.code === 'SOFT') {
            throw new SoftPromotionIneligibilityError(
              'soft',
              'BXGY_QTY',
              'INSUFFICIENT_QTY',
              validation('SOFT', 0),
            );
          }
          if (input.code === 'MANUAL') {
            return validation('MANUAL', 100);
          }
          return validation(input.code, 40);
        },
        setPlatformPromotions: setters.setPlatformPromotions,
        setStorePromotion: setters.setStorePromotion,
      }),
    );

    expect(result.settled).toBe(true);
    expect(result.appliedPlatformCode).toBe('OK');
    expect(result.appliedStoreCodes).toEqual({});
    expect(setters.setPlatformPromotions).toHaveBeenCalledWith([
      expect.objectContaining({ code: 'OK' }),
    ]);
    expect(setters.setStorePromotion).not.toHaveBeenCalled();
  });

  it('soft-fails a store lane when active list fetch throws', async () => {
    const setters = createSetters();

    await expect(
      runCheckoutAutoApply(
        baseParams({
          storeIds: ['store-a'],
          storeSubtotals: { 'store-a': 100 },
          platformPromotions: [],
          fetchStorePromotions: async () => {
            throw new Error('network');
          },
          validatePromotion: vi.fn(async () => validation('X', 10)),
          setPlatformPromotions: setters.setPlatformPromotions,
          setStorePromotion: setters.setStorePromotion,
        }),
      ),
    ).resolves.toMatchObject({ settled: true, appliedStoreCodes: {} });

    expect(setters.setStorePromotion).not.toHaveBeenCalled();
  });

  it('keeps each store catalog when a shared list array is mutated after fetch', async () => {
    const setters = createSetters();
    const shared: AutoApplyListPromotion[] = [promo({ id: 'sa', code: 'STORE_A', priority: 1 })];

    const result = await runCheckoutAutoApply(
      baseParams({
        storeIds: ['store-a', 'store-b'],
        storeSubtotals: { 'store-a': 200, 'store-b': 300 },
        platformPromotions: [],
        fetchStorePromotions: async (storeId) => {
          if (storeId === 'store-a') {
            return shared;
          }
          shared.splice(0, shared.length, promo({ id: 'sb', code: 'STORE_B', priority: 1 }));
          return shared;
        },
        validatePromotion: async (input) => validation(input.code, 25),
        setPlatformPromotions: setters.setPlatformPromotions,
        setStorePromotion: setters.setStorePromotion,
      }),
    );

    expect(result.appliedStoreCodes['store-a']).toBe('STORE_A');
    expect(result.appliedStoreCodes['store-b']).toBe('STORE_B');
    expect(setters.setStorePromotion).toHaveBeenCalledWith(
      'store-a',
      expect.objectContaining({ code: 'STORE_A' }),
    );
    expect(setters.setStorePromotion).toHaveBeenCalledWith(
      'store-b',
      expect.objectContaining({ code: 'STORE_B' }),
    );
  });

  it('auto-applies independent winners for three or more stores in one batch write', async () => {
    const setters = createSetters();

    const result = await runCheckoutAutoApply(
      baseParams({
        storeIds: ['store-a', 'store-b', 'store-c'],
        storeSubtotals: { 'store-a': 200, 'store-b': 300, 'store-c': 400 },
        platformPromotions: [],
        fetchStorePromotions: async (storeId) => {
          if (storeId === 'store-a') {
            return [promo({ id: 'a', code: 'STORE_A', priority: 1 })];
          }
          if (storeId === 'store-b') {
            return [promo({ id: 'b', code: 'STORE_B', priority: 1 })];
          }
          return [promo({ id: 'c', code: 'STORE_C', priority: 1 })];
        },
        validatePromotion: async (input) => {
          const amounts: Record<string, number> = {
            STORE_A: 25,
            STORE_B: 35,
            STORE_C: 45,
          };
          return validation(input.code, amounts[input.code] ?? 0);
        },
        setStorePromotionsForStore: setters.setStorePromotionsForStore,
        setStorePromotion: setters.setStorePromotion,
        setPlatformPromotions: setters.setPlatformPromotions,
      }),
    );

    expect(result.appliedStoreCodes).toEqual({
      'store-a': 'STORE_A',
      'store-b': 'STORE_B',
      'store-c': 'STORE_C',
    });
    expect(setters.setStorePromotionsForStore).toHaveBeenCalledTimes(3);
    expect(setters.setStorePromotionsForStore).toHaveBeenCalledWith('store-a', [
      expect.objectContaining({ code: 'STORE_A', discountAmount: 25 }),
    ]);
    expect(setters.setStorePromotionsForStore).toHaveBeenCalledWith('store-b', [
      expect.objectContaining({ code: 'STORE_B', discountAmount: 35 }),
    ]);
    expect(setters.setStorePromotionsForStore).toHaveBeenCalledWith('store-c', [
      expect.objectContaining({ code: 'STORE_C', discountAmount: 45 }),
    ]);
    expect(setters.setStorePromotion).not.toHaveBeenCalled();
  });

  it('does not auto-apply FREESHIP when merchandise is under the 2000 minimum', async () => {
    const setters = createSetters();
    const validatePromotion = vi.fn(async (input: { code: string }) => validation(input.code, 35));

    await runCheckoutAutoApply(
      baseParams({
        platformSubtotal: 1647,
        platformShippingFee: 35,
        platformPromotions: [
          promo({
            id: 'ship',
            code: 'FREESHIP',
            type: 'free_shipping',
            minPurchaseAmount: 2000,
          }),
        ],
        validatePromotion,
        setPlatformPromotions: setters.setPlatformPromotions,
        setStorePromotion: setters.setStorePromotion,
      }),
    );

    expect(validatePromotion).not.toHaveBeenCalled();
    expect(setters.setPlatformPromotions).not.toHaveBeenCalled();
  });

  it('does not auto-apply platform when minimum fails on post-store merchandise (MS-031)', async () => {
    const setters = createSetters();
    const validatePromotion = vi.fn(async (input: { code: string }) => {
      if (input.code === 'STORE200') return validation('STORE200', 200);
      if (input.code === 'PLAT500') return validation('PLAT500', 150);
      return validation(input.code, 0);
    });

    await runCheckoutAutoApply(
      baseParams({
        platformSubtotal: 600,
        storeIds: ['store-1'],
        storeSubtotals: { 'store-1': 600 },
        platformPromotions: [
          promo({ id: 'p', code: 'PLAT500', minPurchaseAmount: 500, priority: 1 }),
        ],
        fetchStorePromotions: async () => [promo({ id: 's', code: 'STORE200', priority: 1 })],
        validatePromotion,
        setPlatformPromotions: setters.setPlatformPromotions,
        setStorePromotion: setters.setStorePromotion,
      }),
    );

    expect(setters.setStorePromotion).toHaveBeenCalledWith(
      'store-1',
      expect.objectContaining({ code: 'STORE200' }),
    );
    expect(setters.setPlatformPromotions).not.toHaveBeenCalled();
    expect(validatePromotion.mock.calls.some((call) => call[0]?.code === 'PLAT500')).toBe(false);
  });

  it('keeps the catalog shipping value when validate returns 0 before the fee is known', async () => {
    const setters = createSetters();

    await runCheckoutAutoApply(
      baseParams({
        platformShippingFee: 0,
        platformPromotions: [
          promo({
            id: 'ship',
            code: 'FREESHIP35',
            type: 'fixed_shipping_discount',
            discountValue: 35,
            maxDiscountAmount: 35,
          }),
        ],
        validatePromotion: async (input) => validation(input.code, 0),
        setPlatformPromotions: setters.setPlatformPromotions,
        setStorePromotion: setters.setStorePromotion,
      }),
    );

    expect(setters.setPlatformPromotions).toHaveBeenCalledWith([
      expect.objectContaining({
        code: 'FREESHIP35',
        type: 'fixed_shipping_discount',
        discountValue: 35,
        maxDiscountAmount: 35,
      }),
    ]);
  });
});
