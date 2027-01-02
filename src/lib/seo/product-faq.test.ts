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

  it('keeps 4–5 short questions per product', () => {
    for (const [productId, items] of Object.entries(PRODUCT_FAQ_BY_PRODUCT_ID)) {
      expect(items.length, productId).toBeGreaterThanOrEqual(4);
      expect(items.length, productId).toBeLessThanOrEqual(5);
      for (const item of items) {
        expect(item.answer.length, item.id).toBeLessThanOrEqual(340);
      }
    }
  });

  // Stating what a medicine treats or how well it works counts as drug advertising.
  it('never states what a product treats or how well it works', () => {
    const claims = /รักษา|บรรเทา|กำจัด|ป้องกัน|ฆ่า|หายขาด|ดีที่สุด|ได้ผล|ประสิทธิภาพ|แก้คัน|แก้ปวด/;
    for (const items of Object.values(PRODUCT_FAQ_BY_PRODUCT_ID)) {
      for (const item of items) {
        expect(`${item.question} ${item.answer}`, item.id).not.toMatch(claims);
      }
    }
  });
});
