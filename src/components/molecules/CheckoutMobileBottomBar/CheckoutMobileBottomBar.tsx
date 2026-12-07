'use client';

import { Button } from '@/components/atoms/Button';
import { useCheckoutTotals } from '@/lib/hooks/useCheckoutTotals';

function formatPrice(amount: number): string {
  return `฿${amount.toLocaleString('th-TH', {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

type CheckoutMobileBottomBarProps = {
  onSubmit: () => void | Promise<void>;
  isSubmitting: boolean;
  canSubmit: boolean;
  submitError?: string | null;
};

export function CheckoutMobileBottomBar({
  onSubmit,
  isSubmitting,
  canSubmit,
  submitError,
}: CheckoutMobileBottomBarProps) {
  const totals = useCheckoutTotals();

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 md:hidden pb-[env(safe-area-inset-bottom,0px)]"
      data-testid="checkout-mobile-bottom-bar"
    >
      <div className="flex flex-col gap-sop-8px rounded-tl-sop-20px rounded-tr-sop-20px bg-sop-base-white px-sop-32px py-sop-12px shadow-[0_-6px_24px_rgba(34,34,41,0.12)]">
        {submitError ? (
          <p
            className="sop-body-xs-regular text-sop-system-error-500"
            role="alert"
            data-testid="checkout-submit-error-mobile"
          >
            {submitError}
          </p>
        ) : null}
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <label className="sop-body-sm-medium text-sop-neutral-gray-300">ยอดชำระเงิน</label>
            <label className="text-sop-secondary-600" data-testid="checkout-mobile-final-price">
              {formatPrice(totals.finalPrice)}
            </label>
          </div>
          <div className="flex flex-col items-end">
            <Button
              className="w-sop-192px"
              variant="primary"
              size="xl"
              type="button"
              disabled={!canSubmit || isSubmitting}
              onClick={() => {
                void onSubmit();
              }}
              data-testid="checkout-submit-mobile"
            >
              {isSubmitting ? 'กำลังดำเนินการ...' : 'ชำระเงิน'}
            </Button>
            {!totals.isShippingComplete ? (
              <span className="mt-1 sop-body-xs-regular text-sop-neutral-gray-400">
                เลือกการจัดส่งก่อน
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
