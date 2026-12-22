import type { FaqItem } from './json-ld';

export type ProductFaqItem = FaqItem & {
  /** Stable per product; used for the accordion element ids. */
  id: string;
};

/**
 * Product-specific Q&A, keyed by product id (UUID — survives slug changes).
 *
 * Content rules: answers come from the product label, and the shop's vet/pharmacist approves
 * every drug-related answer before it is added here. 4–5 questions per product.
 *
 * When a product has entries, its page shows them above the general shop FAQ and emits
 * FAQPage JSON-LD for these product questions only (the general FAQ stays home-page schema).
 */
export const PRODUCT_FAQ_BY_PRODUCT_ID: Readonly<Record<string, readonly ProductFaqItem[]>> = {};

export function getProductFaqItems(productId: string | null | undefined): ProductFaqItem[] {
  if (!productId) {
    return [];
  }
  return [...(PRODUCT_FAQ_BY_PRODUCT_ID[productId] ?? [])];
}
