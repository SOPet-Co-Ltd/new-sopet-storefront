import { describe, expect, it } from 'vitest';
import {
  buildOptionGroups,
  findVariantByOptions,
  optionValueHasStock,
  getDefaultSelectedOptions,
  singleChoiceOptions,
  getDefaultVariant,
  getLowestVariantCatalogPrice,
  isVariantSelectionComplete,
  resolvePurchaseVariant,
  resolveSelectedOptionsFromSearchParams,
  type ProductVariant,
} from './variantUtils';

function variant(
  overrides: Partial<ProductVariant> & Pick<ProductVariant, 'id' | 'price' | 'optionsJson'>,
): ProductVariant {
  return {
    sku: overrides.sku ?? overrides.id,
    stockQuantity: overrides.stockQuantity ?? 10,
    compareAtPrice: null,
    ...overrides,
  };
}

describe('optionValueHasStock', () => {
  it('keeps a size selectable when another quantity of that size still has stock (iss-0099)', () => {
    const variants = [
      variant({
        id: '5mg-5',
        price: 100,
        optionsJson: '{"ขนาด":"5.4 mg","จำนวน":"5 เม็ด"}',
        stockQuantity: 0,
      }),
      variant({
        id: '5mg-10',
        price: 180,
        optionsJson: '{"ขนาด":"5.4 mg","จำนวน":"10 เม็ด"}',
        stockQuantity: 1000,
      }),
      variant({
        id: '16mg-5',
        price: 200,
        optionsJson: '{"ขนาด":"16 mg","จำนวน":"5 เม็ด"}',
        stockQuantity: 0,
      }),
    ];

    expect(optionValueHasStock(variants, 'ขนาด', '5.4 mg')).toBe(true);
    expect(optionValueHasStock(variants, 'ขนาด', '16 mg')).toBe(false);
    expect(optionValueHasStock(variants, 'จำนวน', '5 เม็ด')).toBe(false);
    expect(optionValueHasStock(variants, 'จำนวน', '10 เม็ด')).toBe(true);
  });
});

describe('buildOptionGroups', () => {
  it('keeps option values in the order they were added, not alphabetical', () => {
    const variants = [
      variant({ id: 'v1', price: 100, optionsJson: '{"Size":"S"}' }),
      variant({ id: 'v2', price: 90, optionsJson: '{"Size":"M"}' }),
      variant({ id: 'v3', price: 80, optionsJson: '{"Size":"L"}' }),
      variant({ id: 'v4', price: 70, optionsJson: '{"Size":"XL"}' }),
    ];

    expect(buildOptionGroups(variants).Size).toEqual(['S', 'M', 'L', 'XL']);
  });

  it('keeps option groups in the order they first appear', () => {
    const variants = [
      variant({ id: 'v1', price: 100, optionsJson: '{"size":"M","color":"Red"}' }),
      variant({ id: 'v2', price: 100, optionsJson: '{"size":"L","color":"Blue"}' }),
    ];

    expect(Object.keys(buildOptionGroups(variants))).toEqual(['size', 'color']);
    expect(buildOptionGroups(variants).size).toEqual(['M', 'L']);
  });
});

describe('singleChoiceOptions', () => {
  it('returns the only value when every option group has one choice', () => {
    const variants = [variant({ id: 'only', price: 159, optionsJson: '{"Size":"1kg"}' })];

    expect(singleChoiceOptions(variants)).toEqual({ Size: '1kg' });
  });

  it('returns null when any group has more than one value', () => {
    const variants = [
      variant({ id: 'a', price: 89, optionsJson: '{"Size":"500g"}' }),
      variant({ id: 'b', price: 159, optionsJson: '{"Size":"1kg"}' }),
    ];

    expect(singleChoiceOptions(variants)).toBeNull();
  });
});

describe('getDefaultVariant / getDefaultSelectedOptions', () => {
  it('selects the cheapest in-stock variant', () => {
    const variants = [
      variant({ id: 'expensive', price: 200, optionsJson: '{"test":"test2"}', stockQuantity: 5 }),
      variant({ id: 'cheap', price: 80, optionsJson: '{"test":"Test"}', stockQuantity: 3 }),
      variant({ id: 'mid', price: 120, optionsJson: '{"test":"test"}', stockQuantity: 2 }),
    ];

    expect(getDefaultVariant(variants)?.id).toBe('cheap');
    expect(getDefaultSelectedOptions(variants)).toEqual({ test: 'Test' });
  });

  it('on equal price, picks the first by stable id order', () => {
    const variants = [
      variant({ id: 'z-id', price: 100, optionsJson: '{"test":"test2"}' }),
      variant({ id: 'a-id', price: 100, optionsJson: '{"test":"Test"}' }),
      variant({ id: 'm-id', price: 100, optionsJson: '{"test":"test"}' }),
    ];

    expect(getDefaultVariant(variants)?.id).toBe('a-id');
    expect(getDefaultSelectedOptions(variants)).toEqual({ test: 'Test' });
  });

  it('skips out-of-stock cheaper variants when an in-stock option exists', () => {
    const variants = [
      variant({ id: 'oos-cheap', price: 50, optionsJson: '{"test":"test2"}', stockQuantity: 0 }),
      variant({ id: 'in-stock', price: 100, optionsJson: '{"test":"Test"}', stockQuantity: 4 }),
    ];

    expect(getDefaultVariant(variants)?.id).toBe('in-stock');
  });

  it('falls back to cheapest overall when every variant is out of stock', () => {
    const variants = [
      variant({ id: 'expensive', price: 200, optionsJson: '{"test":"test2"}', stockQuantity: 0 }),
      variant({ id: 'cheap', price: 80, optionsJson: '{"test":"Test"}', stockQuantity: 0 }),
    ];

    expect(getDefaultVariant(variants)?.id).toBe('cheap');
  });

  it('returns null / empty options when there are no variants', () => {
    expect(getDefaultVariant([])).toBeNull();
    expect(getDefaultSelectedOptions([])).toEqual({});
    expect(getDefaultSelectedOptions(null)).toEqual({});
  });
});

describe('resolveSelectedOptionsFromSearchParams', () => {
  const variants = [
    variant({ id: 'v-test2', price: 200, optionsJson: '{"test":"test2"}' }),
    variant({ id: 'v-Test', price: 80, optionsJson: '{"test":"Test"}' }),
    variant({ id: 'v-test', price: 120, optionsJson: '{"test":"test"}' }),
  ];

  it('selects the variant matching shared query params', () => {
    const params = new URLSearchParams('test=test');
    expect(resolveSelectedOptionsFromSearchParams(variants, params)).toEqual({ test: 'test' });
  });

  it('returns empty when query has no option keys', () => {
    const params = new URLSearchParams('utm_source=share');
    expect(resolveSelectedOptionsFromSearchParams(variants, params)).toEqual({});
  });

  it('ignores invalid option values and returns empty', () => {
    const params = new URLSearchParams('test=unknown');
    expect(resolveSelectedOptionsFromSearchParams(variants, params)).toEqual({});
  });

  it('returns only valid keys from the URL without filling other dimensions', () => {
    const multi = [
      variant({
        id: 'red-m',
        price: 150,
        optionsJson: '{"color":"Red","size":"M"}',
      }),
      variant({
        id: 'blue-l',
        price: 100,
        optionsJson: '{"color":"Blue","size":"L"}',
      }),
      variant({
        id: 'blue-m',
        price: 120,
        optionsJson: '{"color":"Blue","size":"M"}',
      }),
    ];

    expect(
      resolveSelectedOptionsFromSearchParams(multi, new URLSearchParams('color=Blue')),
    ).toEqual({ color: 'Blue' });
  });
});

describe('findVariantByOptions / resolvePurchaseVariant', () => {
  const variants = [
    variant({ id: 'v-small', price: 80, optionsJson: '{"size":"S"}', stockQuantity: 2 }),
    variant({ id: 'v-large', price: 100, optionsJson: '{"size":"L"}', stockQuantity: 5 }),
  ];

  it('findVariantByOptions returns null when nothing is selected', () => {
    expect(findVariantByOptions(variants, {})).toBeNull();
  });

  it('resolvePurchaseVariant returns null until every option is chosen', () => {
    expect(resolvePurchaseVariant(variants, {})).toBeNull();
    expect(resolvePurchaseVariant(variants, { size: 'S' })?.id).toBe('v-small');
  });

  it('isVariantSelectionComplete is false with empty selection', () => {
    expect(isVariantSelectionComplete(variants, {})).toBe(false);
    expect(isVariantSelectionComplete(variants, { size: 'L' })).toBe(true);
  });

  it('getLowestVariantCatalogPrice uses cheapest in-stock variant', () => {
    expect(getLowestVariantCatalogPrice(variants, 999)).toBe(80);
  });
});
