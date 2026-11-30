'use client';

import { toast } from 'sonner';
import { ERROR_CODES } from '@/lib/errors/errorCodes';
import { ERROR_MESSAGES } from '@/lib/errors/errorMessages';

const VARIANT_REQUIRED_TOAST_ID = 'variant-required';

/** Desktop PDP feedback when purchase is attempted without a complete variant selection. */
export function showVariantRequiredToast(): void {
  toast.error(ERROR_MESSAGES[ERROR_CODES.VARIANT_REQUIRED], {
    id: VARIANT_REQUIRED_TOAST_ID,
    duration: 4000,
  });
}
