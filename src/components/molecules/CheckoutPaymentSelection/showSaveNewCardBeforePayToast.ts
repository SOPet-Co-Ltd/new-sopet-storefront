'use client';

import { toast } from 'sonner';
import { SAVE_NEW_CARD_BEFORE_PAY_MESSAGE } from './checkoutCardPaymentBridge';

const SAVE_NEW_CARD_BEFORE_PAY_TOAST_ID = 'checkout-save-new-card-before-pay';

/** Shown when pay is tapped before บันทึก on the add-new-card form. */
export function showSaveNewCardBeforePayToast(): void {
  toast.error(SAVE_NEW_CARD_BEFORE_PAY_MESSAGE, {
    id: SAVE_NEW_CARD_BEFORE_PAY_TOAST_ID,
    duration: 4000,
  });
}
