export const PRODUCT_DETAILS_SCROLL_TARGET_TEST_ID = 'product-details-scroll-target';

export function scrollToProductDetails(): void {
  if (typeof document === 'undefined') return;

  const target = document.querySelector(`[data-testid="${PRODUCT_DETAILS_SCROLL_TARGET_TEST_ID}"]`);

  if (target instanceof HTMLElement) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
