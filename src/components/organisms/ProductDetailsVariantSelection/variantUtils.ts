import {
  computeSaleUnitPrice,
  pickCampaignItem,
  type ActiveSaleCampaignItem,
} from '@/lib/catalog/resolve-compare-at-price';
import type { ProductDetail } from '@/lib/hooks/useProduct';

export type ProductVariant = NonNullable<ProductDetail['variants']>[number];

export type VariantOptions = Record<string, string>;

const LOCALE = 'th';

function compareStrings(a: string, b: string): number {
  // Use accent/case-sensitive compare so values like "Test" vs "test" stay deterministic.
  return a.localeCompare(b, LOCALE, { numeric: true, sensitivity: 'variant' });
}

export function parseVariantOptions(optionsJson: string | null): VariantOptions {
  if (!optionsJson) return {};

  try {
    const parsed: unknown = JSON.parse(optionsJson);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return {};
    }

    const result: VariantOptions = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'string') {
        result[key] = value;
      }
    }
    return result;
  } catch {
    return {};
  }
}

/**
 * Option chips follow the order values were added. The API returns variants in
 * that saved order, so the first time a value appears is its display position.
 */
export function buildOptionGroups(
  variants: ProductVariant[] | null | undefined,
): Record<string, string[]> {
  const groups = new Map<string, string[]>();

  for (const variant of variants ?? []) {
    const options = parseVariantOptions(variant.optionsJson);
    for (const [key, value] of Object.entries(options)) {
      const values = groups.get(key) ?? [];
      if (!groups.has(key)) {
        groups.set(key, values);
      }
      if (!values.includes(value)) {
        values.push(value);
      }
    }
  }

  return Object.fromEntries(groups);
}

/** An option value stays selectable while any SKU that uses it still has stock. */
export function optionValueHasStock(
  variants: ProductVariant[] | null | undefined,
  optionKey: string,
  optionValue: string,
): boolean {
  return (variants ?? []).some((variant) => {
    if (variant.stockQuantity <= 0) return false;
    const options = parseVariantOptions(variant.optionsJson);
    return options[optionKey] === optionValue;
  });
}

export function findVariantByOptions(
  variants: ProductVariant[] | null | undefined,
  selectedOptions: VariantOptions,
): ProductVariant | null {
  const entries = Object.entries(selectedOptions);
  if (entries.length === 0) {
    return null;
  }

  return (
    variants?.find((variant) => {
      const options = parseVariantOptions(variant.optionsJson);
      return entries.every(([key, value]) => options[key] === value);
    }) ?? null
  );
}

/** True when every option dimension has a selected value (or there are no option groups). */
export function isVariantSelectionComplete(
  variants: ProductVariant[] | null | undefined,
  selectedOptions: VariantOptions,
): boolean {
  const groups = buildOptionGroups(variants);
  const groupKeys = Object.keys(groups);
  if (groupKeys.length === 0) return true;
  return groupKeys.every((key) => Boolean(selectedOptions[key]));
}

/**
 * Variant used for purchase, stock, and full price/discount UI.
 * Incomplete chip selection → null. No option groups → cheapest default variant.
 */
export function resolvePurchaseVariant(
  variants: ProductVariant[] | null | undefined,
  selectedOptions: VariantOptions,
): ProductVariant | null {
  const groups = buildOptionGroups(variants);
  const groupKeys = Object.keys(groups);

  if (groupKeys.length === 0) {
    return getDefaultVariant(variants);
  }

  if (!isVariantSelectionComplete(variants, selectedOptions)) {
    return null;
  }

  return findVariantByOptions(variants, selectedOptions);
}

/** Catalog unit price of the cheapest in-stock variant (same pool as getDefaultVariant). */
export function getLowestVariantCatalogPrice(
  variants: ProductVariant[] | null | undefined,
  basePrice: number,
): number {
  const cheapest = getDefaultVariant(variants);
  return cheapest?.price ?? basePrice;
}

/** Min payable unit across the in-stock pool (or all variants if none in stock), including campaign sale units. */
export function getLowestPayableUnitPrice(
  variants: ProductVariant[] | null | undefined,
  basePrice: number,
  productId: string,
  campaignItems: ActiveSaleCampaignItem[] | null | undefined,
): number {
  if (!variants?.length) {
    return basePrice > 0 ? basePrice : 0;
  }

  const inStock = variants.filter((variant) => variant.stockQuantity > 0);
  const pool = inStock.length > 0 ? inStock : variants;

  let min = Infinity;
  for (const variant of pool) {
    const campaignItem = pickCampaignItem(campaignItems, productId, variant.id);
    const catalog = variant.price;
    const payable = computeSaleUnitPrice(catalog, campaignItem?.discountPercent) ?? catalog;
    if (payable > 0) {
      min = Math.min(min, payable);
    }
  }

  if (min === Infinity) {
    return basePrice > 0 ? basePrice : 0;
  }

  return min;
}

/**
 * Prefer the cheapest in-stock variant. On a price tie, pick the first by
 * stable id order. If every variant is out of stock, fall back to cheapest overall.
 */
export function getDefaultVariant(
  variants: ProductVariant[] | null | undefined,
): ProductVariant | null {
  if (!variants?.length) return null;

  const byPriceThenId = (a: ProductVariant, b: ProductVariant) =>
    a.price - b.price || compareStrings(a.id, b.id);

  const inStock = variants.filter((variant) => variant.stockQuantity > 0);
  const pool = inStock.length > 0 ? inStock : variants;

  return [...pool].sort(byPriceThenId)[0] ?? null;
}

/**
 * Options to preselect when every dimension has only one value.
 * Multiple choices in any group return null so the customer still picks.
 */
export function singleChoiceOptions(
  variants: ProductVariant[] | null | undefined,
): VariantOptions | null {
  const groups = buildOptionGroups(variants);
  const keys = Object.keys(groups);
  if (keys.length === 0) return null;
  if (!keys.every((key) => groups[key].length === 1)) return null;

  return Object.fromEntries(keys.map((key) => [key, groups[key][0]]));
}

export function getDefaultSelectedOptions(
  variants: ProductVariant[] | null | undefined,
): VariantOptions {
  const defaultVariant = getDefaultVariant(variants);
  if (!defaultVariant) return {};
  return parseVariantOptions(defaultVariant.optionsJson);
}

/**
 * Resolve selection from shared PDP query params (e.g. `?test=test`).
 * Applies only valid option keys/values from the URL; does not pre-select chips otherwise.
 */
export function resolveSelectedOptionsFromSearchParams(
  variants: ProductVariant[] | null | undefined,
  searchParams: Pick<URLSearchParams, 'get'> | null | undefined,
): VariantOptions {
  if (!variants?.length) return {};
  if (!searchParams) return {};

  const groups = buildOptionGroups(variants);
  const urlOptions: VariantOptions = {};

  for (const [key, values] of Object.entries(groups)) {
    const raw = searchParams.get(key);
    if (raw != null && values.includes(raw)) {
      urlOptions[key] = raw;
    }
  }

  return urlOptions;
}

export function formatOptionLabel(key: string): string {
  return key.charAt(0).toUpperCase() + key.slice(1);
}

export function toSearchParamsGetter(
  raw: Record<string, string | string[] | undefined> | undefined,
): Pick<URLSearchParams, 'get'> | null {
  if (!raw) return null;

  return {
    get(key: string) {
      const value = raw[key];
      if (typeof value === 'string') return value;
      if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
      return null;
    },
  };
}

export function readClientSearchParams(): Pick<URLSearchParams, 'get'> | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search);
}
