import { describe, expect, it } from 'vitest';
import {
  appendListingSearchQueryToProductHref,
  readListingSearchQueryFromParams,
} from './listingSearchQuery';

describe('listingSearchQuery', () => {
  it('reads q from search params', () => {
    expect(readListingSearchQueryFromParams({ q: ' อาหารแมว ' })).toBe('อาหารแมว');
  });

  it('appends encoded q to product href', () => {
    expect(appendListingSearchQueryToProductHref('/product/foo-bar', 'อาหารแมว')).toBe(
      '/product/foo-bar?q=%E0%B8%AD%E0%B8%B2%E0%B8%AB%E0%B8%B2%E0%B8%A3%E0%B9%81%E0%B8%A1%E0%B8%A7',
    );
  });
});
