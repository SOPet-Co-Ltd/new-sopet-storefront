'use client';

import { toast } from 'sonner';

const VARIANT_REQUIRED_TOAST_ID = 'variant-required';

export const VARIANT_REQUIRED_TOAST_MESSAGE = 'กรุณาเลือกสินค้า';

export const VARIANT_REQUIRED_EVENT = 'sopet:variant-required';

/** PDP feedback when purchase is attempted without a complete variant selection. */
export function showVariantRequiredToast(): void {
  toast.error(VARIANT_REQUIRED_TOAST_MESSAGE, {
    id: VARIANT_REQUIRED_TOAST_ID,
    duration: 4000,
  });

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(VARIANT_REQUIRED_EVENT));
  }
}
