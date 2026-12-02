import { describe, expect, it } from 'vitest';
import {
  formatAvailablePromotionSuggestion,
  getPlatformPromotionSectionStage,
  isUnderMinPurchase,
  shouldClearAppliedPlatformPromotion,
} from '@/lib/checkout/platformPromotionUtils';

describe('platformPromotionUtils', () => {
  describe('getPlatformPromotionSectionStage', () => {
    it('returns active when a promotion is applied', () => {
      expect(getPlatformPromotionSectionStage(true, 2)).toBe('active');
      expect(getPlatformPromotionSectionStage(true, 0)).toBe('active');
    });

    it('returns suggest when promotions are available but none applied', () => {
      expect(getPlatformPromotionSectionStage(false, 2)).toBe('suggest');
      expect(getPlatformPromotionSectionStage(false, 1)).toBe('suggest');
    });

    it('returns empty when no promotions are available', () => {
      expect(getPlatformPromotionSectionStage(false, 0)).toBe('empty');
    });
  });

  describe('isUnderMinPurchase', () => {
    it('is under the minimum when merchandise is below 2000, shipping excluded', () => {
      expect(isUnderMinPurchase(1647, 2000)).toBe(true);
      expect(isUnderMinPurchase(1682, 2000)).toBe(true);
    });

    it('allows the coupon once merchandise reaches the minimum', () => {
      expect(isUnderMinPurchase(2000, 2000)).toBe(false);
      expect(isUnderMinPurchase(2695, 2000)).toBe(false);
    });

    it('treats a missing or zero minimum as no minimum', () => {
      expect(isUnderMinPurchase(100, null)).toBe(false);
      expect(isUnderMinPurchase(100, 0)).toBe(false);
    });
  });

  describe('shouldClearAppliedPlatformPromotion', () => {
    const freeship = { code: 'FREESHIP', minPurchaseAmount: 2000 };

    it('clears FREESHIP when the applied coupon is under the merchandise minimum', () => {
      expect(shouldClearAppliedPlatformPromotion('FREESHIP', 1647, [freeship])).toBe(true);
    });

    it('keeps FREESHIP when merchandise meets the minimum', () => {
      expect(shouldClearAppliedPlatformPromotion('FREESHIP', 2695, [freeship])).toBe(false);
    });
  });

  describe('formatAvailablePromotionSuggestion', () => {
    it('formats the available promotion count in Thai', () => {
      expect(formatAvailablePromotionSuggestion(2)).toBe('พบ 2 ส่วนลดที่ใช้ได้');
    });
  });
});
