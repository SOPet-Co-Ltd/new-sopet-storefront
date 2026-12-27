'use client';

import type { OrderTrackingQueryState } from '@/lib/hooks/useOrderTracking';
import { OrderTrackingErrorState } from './order-tracking-error-state';
import { OrderTrackingNotFoundState } from './order-tracking-not-found-state';
import { OrderTrackingPhoneVerifyForm } from './order-tracking-phone-verify-form';
import { OrderTrackingSuccessCard } from './order-tracking-success-card';

const VERIFICATION_FAILED_MESSAGE =
  'ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบเลขคำสั่งซื้อและเลขท้าย 4 ตัวของเบอร์โทรศัพท์อีกครั้ง';
const RATE_LIMITED_MESSAGE = 'ลองใหม่อีกครั้งในภายหลัง เนื่องจากมีการตรวจสอบบ่อยเกินไป';

type OrderTrackingPageContentProps = {
  orderNumber: string;
  queryState: OrderTrackingQueryState;
  refetch: () => void;
  onVerifyPhone: (phoneLast4: string) => void;
};

export function OrderTrackingPageContent({
  orderNumber,
  queryState,
  refetch,
  onVerifyPhone,
}: OrderTrackingPageContentProps) {
  const showVerifyForm =
    queryState.status === 'awaiting-verification' ||
    queryState.status === 'loading' ||
    queryState.status === 'verification-failed' ||
    queryState.status === 'rate-limited';

  const verifyErrorMessage =
    queryState.status === 'verification-failed'
      ? VERIFICATION_FAILED_MESSAGE
      : queryState.status === 'rate-limited'
        ? RATE_LIMITED_MESSAGE
        : null;

  return (
    <div
      className="mx-auto min-h-dvh w-full max-w-4xl space-y-6 px-4 py-8 md:py-12"
      data-order-number={orderNumber}
    >
      {showVerifyForm ? (
        <OrderTrackingPhoneVerifyForm
          orderNumber={orderNumber}
          isSubmitting={queryState.status === 'loading'}
          errorMessage={verifyErrorMessage}
          onSubmit={onVerifyPhone}
        />
      ) : null}
      {queryState.status === 'not-found' ? <OrderTrackingNotFoundState /> : null}
      {queryState.status === 'error' ? <OrderTrackingErrorState onRetry={refetch} /> : null}
      {queryState.status === 'success' ? (
        <OrderTrackingSuccessCard
          order={queryState.data}
          status={queryState.data.status}
          items={queryState.data.items}
        />
      ) : null}
    </div>
  );
}
