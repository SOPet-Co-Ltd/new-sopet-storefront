import { describe, expect, it } from 'vitest';

import { getProductFaqItems, PRODUCT_FAQ_BY_PRODUCT_ID } from './product-faq';

describe('getProductFaqItems', () => {
  it('returns an empty list for a missing id or a product without Q&A', () => {
    expect(getProductFaqItems(undefined)).toEqual([]);
    expect(getProductFaqItems(null)).toEqual([]);
    expect(getProductFaqItems('no-faq-product')).toEqual([]);
  });

  it('has unique, non-empty question ids within every product', () => {
    for (const [productId, items] of Object.entries(PRODUCT_FAQ_BY_PRODUCT_ID)) {
      const ids = items.map((item) => item.id);
      expect(new Set(ids).size, productId).toBe(ids.length);
      for (const item of items) {
        expect(item.id.trim(), productId).not.toBe('');
        expect(item.question.trim(), productId).not.toBe('');
        expect(item.answer.trim(), productId).not.toBe('');
      }
    }
  });
});
