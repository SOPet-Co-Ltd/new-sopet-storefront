'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { OrderTrackingPageContent } from '@/components/order-tracking/order-tracking-page-content';
import { useOrderTracking } from '@/lib/hooks/useOrderTracking';

export default function OrderTrackingPage() {
  const params = useParams<{ orderNumber: string }>();
  const [verification, setVerification] = useState<{
    orderNumber: string;
    phoneLast4: string;
  }>({ orderNumber: '', phoneLast4: '' });

  const submittedPhoneLast4 =
    verification.orderNumber === (params.orderNumber ?? '') ? verification.phoneLast4 : '';

  const { orderNumber, queryState, refetch } = useOrderTracking(
    params.orderNumber,
    submittedPhoneLast4,
  );

  const handleVerifyPhone = (phoneLast4: string) => {
    if (phoneLast4 === submittedPhoneLast4) {
      refetch();
      return;
    }
    setVerification({
      orderNumber: params.orderNumber ?? '',
      phoneLast4,
    });
  };

  return (
    <OrderTrackingPageContent
      orderNumber={orderNumber}
      queryState={queryState}
      refetch={refetch}
      onVerifyPhone={handleVerifyPhone}
    />
  );
}
