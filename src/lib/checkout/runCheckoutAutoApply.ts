import {
  ActivePlatformPromotionsDocument,
  ActiveStorePromotionsDocument,
  type ValidatePromotionInput,
} from '@/lib/graphql/generated/graphql';
import type { PromotionValidation } from '@/lib/hooks/useCheckout';
import {
  rankAutoApplyPromotions,
  type AutoApplyCandidate,
  type ScoredAutoApplyCandidate,
} from '@/lib/checkout/rankAutoApplyPromotions';
import { hasStoreLanePromotions } from '@/lib/checkout/appliedPromotionTypes';
import type { AppliedPlatformPromotion } from '@/lib/checkout/appliedPromotionTypes';
import {
  parseStorePromotionConditions,
  type PromotionEstimateCartLine,
  type StorePromotionSelection,
} from '@/lib/checkout/storePromotionUtils';
import { isUnderMinPurchase } from '@/lib/checkout/platformPromotionUtils';
import { platformItemMerchandiseBaseAfterHypotheticalStoreItemDiscounts } from '@/lib/checkout/promotionStackBasis';
import { isShippingPromotionType } from '@/lib/checkout/storePromotionUtils';
import { validateCheckoutPromotionCode } from '@/lib/checkout/validateCheckoutPromotion';

/** Active-list row shape used for auto-apply candidacy (platform or store). */
export type AutoApplyListPromotion = {
  id: string;
  code: string;
  name?: string | null;
  type?: string | null;
  discountValue?: number | null;
  maxDiscountAmount?: number | null;
  minPurchaseAmount?: number | null;
  priority?: number | null;
  autoApply?: boolean | null;
  conditions?: string | null;
};

export type AutoApplyApolloClient = {
  /** Apollo Client 4 types `query` as `Promise<unknown>` — narrow via `readAutoApplyQueryData`. */
  query: (options: {
    query: typeof ActiveStorePromotionsDocument | typeof ActivePlatformPromotionsDocument;
    variables?: { storeId?: string } | Record<string, never>;
    fetchPolicy?: 'network-only' | 'cache-first' | 'no-cache' | 'cache-only';
    context?: { queryDeduplication?: boolean };
  }) => Promise<unknown>;
};

/** Detach list rows from Apollo cache proxies so overlapping store fetches cannot alias. */
function snapshotPromotionList(
  promotions: AutoApplyListPromotion[] | null | undefined,
): AutoApplyListPromotion[] {
  if (!promotions?.length) {
    return [];
  }
  // Explicit fields (not object spread) so live Apollo proxies cannot leak into later stores.
  return promotions.map((promo) => ({
    id: promo.id,
    code: promo.code,
    name: promo.name,
    type: promo.type,
    discountValue: promo.discountValue,
    maxDiscountAmount: promo.maxDiscountAmount,
    minPurchaseAmount: promo.minPurchaseAmount,
    priority: promo.priority,
    autoApply: promo.autoApply,
    conditions: promo.conditions,
  }));
}

function readAutoApplyQueryData(result: unknown):
  | {
      activeStorePromotions?: AutoApplyListPromotion[];
      activePlatformPromotions?: AutoApplyListPromotion[];
    }
  | null
  | undefined {
  if (!result || typeof result !== 'object' || !('data' in result)) {
    return undefined;
  }
  const data = (result as { data?: unknown }).data;
  if (data == null) {
    return data as null | undefined;
  }
  if (typeof data !== 'object') {
    return undefined;
  }
  return data as {
    activeStorePromotions?: AutoApplyListPromotion[];
    activePlatformPromotions?: AutoApplyListPromotion[];
  };
}

export type RunCheckoutAutoApplyParams = {
  /** C1 snapshot — platform lane empty when no codes are applied. */
  platformPromotionCodes: string[];
  /** C1 snapshot — store emptiness = no promotions on that store lane. */
  storePromotionsByStoreId: Record<
    string,
    StorePromotionSelection | StorePromotionSelection[] | null | undefined
  >;
  storeIds: string[];
  platformSubtotal: number;
  storeSubtotals: Record<string, number>;
  /** Order-wide shipping fee for platform-lane shipping promos. */
  platformShippingFee?: number;
  /** Per-store shipping fee for store-lane shipping promos. */
  storeShippingFees?: Record<string, number>;
  platformLines?: PromotionEstimateCartLine[];
  storeLinesByStoreId?: Record<string, PromotionEstimateCartLine[]>;
  /**
   * Platform active list (from page-level query). When empty and `client` is set,
   * runner also `client.query`s ActivePlatformPromotions (readiness race safety).
   */
  platformPromotions: AutoApplyListPromotion[];
  validatePromotion: (input: ValidatePromotionInput) => Promise<PromotionValidation | undefined>;
  /** Guest contact phone for usagePerCustomer preview during auto-apply. */
  guestPhone?: string | null;
  /** Apollo client for per-store (and optional platform) `client.query` prefetch. */
  client?: AutoApplyApolloClient;
  /** Test seam — overrides platform list fetch. */
  fetchPlatformPromotions?: () => Promise<AutoApplyListPromotion[]>;
  /** Test seam — overrides `client.query` per storeId. */
  fetchStorePromotions?: (storeId: string) => Promise<AutoApplyListPromotion[]>;
  setPlatformPromotions: (promotions: AppliedPlatformPromotion[]) => void;
  setStorePromotion: (storeId: string, promotion: StorePromotionSelection) => void;
  setStorePromotionsForStore?: (
    storeId: string,
    promotions: NonNullable<StorePromotionSelection>[],
  ) => void;
  /**
   * Preferred N-store write — one state update for every store winner.
   * Falls back to repeated `setStorePromotion` when omitted (tests / older callers).
   */
  setStorePromotions?: (updates: Record<string, StorePromotionSelection>) => void;
};

export type RunCheckoutAutoApplyResult = {
  /** Always true when the runner returns — caller should `markAutoApplyAttempted`. */
  settled: true;
  appliedPlatformCode: string | null;
  appliedStoreCodes: Record<string, string>;
};

type ScoredWithConditions = ScoredAutoApplyCandidate & {
  listConditions?: string | null;
};

function toCandidate(promo: AutoApplyListPromotion): AutoApplyCandidate {
  return {
    id: promo.id,
    code: promo.code,
    priority: promo.priority ?? 0,
    autoApply: promo.autoApply === true,
    name: promo.name,
    type: promo.type,
    discountValue: promo.discountValue,
    maxDiscountAmount: promo.maxDiscountAmount,
  };
}

async function scoreLaneCandidates(
  promotions: AutoApplyListPromotion[],
  options: {
    subtotal: number;
    storeId?: string;
    shippingFee?: number;
    lines?: PromotionEstimateCartLine[];
    guestPhone?: string | null;
    validatePromotion: RunCheckoutAutoApplyParams['validatePromotion'];
  },
): Promise<ScoredWithConditions[]> {
  const eligible = promotions.filter(
    (promo) =>
      promo.autoApply === true && !isUnderMinPurchase(options.subtotal, promo.minPurchaseAmount),
  );

  const scoredOrNull = await Promise.all(
    eligible.map(async (promo): Promise<ScoredWithConditions | null> => {
      try {
        const validation = await validateCheckoutPromotionCode({
          code: promo.code,
          subtotal: options.subtotal,
          storeId: options.storeId,
          shippingFee: options.shippingFee,
          lines: options.lines,
          guestPhone: options.guestPhone,
          validatePromotion: options.validatePromotion,
        });

        return {
          ...toCandidate(promo),
          autoApply: true,
          discountAmount: validation.discountAmount,
          validation,
          listConditions: promo.conditions,
        };
      } catch {
        // Soft/hard validate failures: skip candidate; never throw to error boundary.
        return null;
      }
    }),
  );

  return scoredOrNull.filter((entry): entry is ScoredWithConditions => entry != null);
}

function applyPlatformWinner(
  winner: ScoredWithConditions,
  setters: Pick<RunCheckoutAutoApplyParams, 'setPlatformPromotions'>,
): void {
  const productId = parseStorePromotionConditions(winner.listConditions).productId ?? null;
  setters.setPlatformPromotions([
    {
      code: winner.validation.code,
      name: winner.validation.name,
      discountAmount: winner.validation.discountAmount,
      type: winner.type ?? null,
      discountValue: winner.discountValue ?? null,
      maxDiscountAmount: winner.maxDiscountAmount ?? null,
      freeUnits: winner.validation.freeUnits ?? null,
      productId,
    },
  ]);
}

function buildStorePromotionSelection(winner: ScoredWithConditions): StorePromotionSelection {
  const productId = parseStorePromotionConditions(winner.listConditions).productId ?? null;
  return {
    code: winner.validation.code,
    name: winner.validation.name,
    discountAmount: winner.validation.discountAmount,
    type: winner.type ?? null,
    discountValue: winner.discountValue ?? null,
    maxDiscountAmount: winner.maxDiscountAmount ?? null,
    freeUnits: winner.validation.freeUnits ?? null,
    productId,
  };
}

async function fetchPlatformList(
  params: Pick<
    RunCheckoutAutoApplyParams,
    'client' | 'fetchPlatformPromotions' | 'platformPromotions'
  >,
): Promise<AutoApplyListPromotion[]> {
  try {
    if (params.fetchPlatformPromotions) {
      return snapshotPromotionList(await params.fetchPlatformPromotions());
    }

    // Prefer imperative client.query when available (closes hook readiness race).
    // no-cache + no dedupe: each store/platform fetch must be an independent round-trip.
    if (params.client) {
      const result = await params.client.query({
        query: ActivePlatformPromotionsDocument,
        variables: {},
        fetchPolicy: 'no-cache',
        context: { queryDeduplication: false },
      });
      return snapshotPromotionList(readAutoApplyQueryData(result)?.activePlatformPromotions);
    }
  } catch {
    // Fall through to provided list.
  }

  return snapshotPromotionList(params.platformPromotions);
}

async function fetchStoreList(
  storeId: string,
  params: Pick<RunCheckoutAutoApplyParams, 'client' | 'fetchStorePromotions'>,
): Promise<AutoApplyListPromotion[] | null> {
  try {
    if (params.fetchStorePromotions) {
      return snapshotPromotionList(await params.fetchStorePromotions(storeId));
    }

    if (!params.client) {
      return [];
    }

    const result = await params.client.query({
      query: ActiveStorePromotionsDocument,
      variables: { storeId },
      fetchPolicy: 'no-cache',
      context: { queryDeduplication: false },
    });

    return snapshotPromotionList(readAutoApplyQueryData(result)?.activeStorePromotions);
  } catch {
    // Active list fetch error → soft-fail that store lane.
    return null;
  }
}

/**
 * One-shot checkout auto-apply orchestration (Design Doc Phase C / MSA Element C).
 * C1: snapshot emptiness before any validate/apply. Prefetch: `client.query` per cart storeId.
 * Soft-fails expected list/validate errors; always returns `settled: true` for once-gate.
 */
export async function runCheckoutAutoApply(
  params: RunCheckoutAutoApplyParams,
): Promise<RunCheckoutAutoApplyResult> {
  // C1 snapshot — before any I/O (UI-AA-006 / Mount Sequence step 5).
  const platformEmpty = params.platformPromotionCodes.length === 0;
  const emptyStoreIds = params.storeIds.filter(
    (storeId) => !hasStoreLanePromotions(params.storePromotionsByStoreId, storeId),
  );

  const appliedStoreCodes: Record<string, string> = {};
  let appliedPlatformCode: string | null = null;

  // Prefetch platform in parallel with stores. Store catalogs are sequential so a
  // shared/live list cannot be overwritten before we snapshot the previous store.
  const platformListPromise = fetchPlatformList(params);
  const storeLists: Array<{
    storeId: string;
    list: AutoApplyListPromotion[] | null;
  }> = [];
  for (const storeId of params.storeIds) {
    storeLists.push({ storeId, list: await fetchStoreList(storeId, params) });
  }
  const platformList = await platformListPromise;
  const listByStoreId = new Map(storeLists.map((entry) => [entry.storeId, entry.list]));

  let platformWinner: ScoredWithConditions | undefined;
  const storeWinnerById = new Map<string, ScoredWithConditions>();

  // Store lanes first (MS-031); platform minimum / percentage uses merchandise after store item discounts.
  for (const storeId of emptyStoreIds) {
    const list = listByStoreId.get(storeId);
    if (list == null) {
      continue;
    }

    try {
      const scored = await scoreLaneCandidates(list, {
        subtotal: params.storeSubtotals[storeId] ?? 0,
        storeId,
        shippingFee: params.storeShippingFees?.[storeId] ?? 0,
        lines: params.storeLinesByStoreId?.[storeId],
        guestPhone: params.guestPhone,
        validatePromotion: params.validatePromotion,
      });
      const ranked = rankAutoApplyPromotions(scored);
      const winner = ranked[0] as ScoredWithConditions | undefined;
      if (!winner) {
        continue;
      }
      storeWinnerById.set(storeId, winner);
    } catch {
      // Soft-fail store lane.
    }
  }

  if (platformEmpty) {
    let hypotheticalStoreItemDiscount = 0;
    for (const winner of storeWinnerById.values()) {
      if (!isShippingPromotionType(winner.type)) {
        hypotheticalStoreItemDiscount += Math.max(0, winner.validation.discountAmount);
      }
    }
    const platformMerchBase = platformItemMerchandiseBaseAfterHypotheticalStoreItemDiscounts(
      params.platformSubtotal,
      hypotheticalStoreItemDiscount,
    );

    try {
      const scored = await scoreLaneCandidates(platformList, {
        subtotal: platformMerchBase,
        shippingFee: params.platformShippingFee ?? 0,
        lines: params.platformLines,
        guestPhone: params.guestPhone,
        validatePromotion: params.validatePromotion,
      });
      const ranked = rankAutoApplyPromotions(scored);
      platformWinner = ranked[0] as ScoredWithConditions | undefined;
    } catch {
      // Soft-fail platform lane.
    }
  }

  // Apply after every lane has scored. Store winners land in one provider write
  // so sibling lanes cannot drop when N>2 or when shipping updates interleave.
  if (platformWinner) {
    applyPlatformWinner(platformWinner, params);
    appliedPlatformCode = platformWinner.validation.code;
  }

  if (storeWinnerById.size > 0) {
    for (const [storeId, winner] of storeWinnerById) {
      const promotion = buildStorePromotionSelection(winner);
      appliedStoreCodes[storeId] = winner.validation.code;
      if (promotion) {
        if (params.setStorePromotionsForStore) {
          params.setStorePromotionsForStore(storeId, [promotion]);
        } else {
          params.setStorePromotion(storeId, promotion);
        }
      }
    }
  }

  return {
    settled: true,
    appliedPlatformCode,
    appliedStoreCodes,
  };
}
