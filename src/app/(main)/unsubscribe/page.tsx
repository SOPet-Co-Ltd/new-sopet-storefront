'use client';

import { useMutation } from '@apollo/client/react';
import { useSearchParams } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/atoms/Button';
import { AccountCard } from '@/components/molecules/account/AccountCard';
import { getErrorMessage } from '@/lib/errors/getErrorMessage';
import { UnsubscribeMarketingEmailDocument } from '@/lib/graphql/generated/graphql';

function UnsubscribeCard({ children }: { children: ReactNode }) {
  return (
    <AccountCard>
      <h1 className="sop-heading-lg-medium mb-4 text-sop-neutral-gray-200">ยกเลิกการรับข่าวสาร</h1>
      {children}
    </AccountCard>
  );
}

export default function UnsubscribePage() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [done, setDone] = useState(false);
  const [unsubscribe, { loading, error }] = useMutation(UnsubscribeMarketingEmailDocument);

  if (!token) {
    return (
      <main className="mx-auto max-w-lg px-4 py-12">
        <UnsubscribeCard>
          <p className="sop-body-sm-regular text-sop-neutral-gray-300">
            ลิงก์นี้ไม่ถูกต้อง กรุณาใช้ลิงก์จากอีเมลที่คุณได้รับ
          </p>
        </UnsubscribeCard>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-lg px-4 py-12">
      <UnsubscribeCard>
        {loading ? (
          <p className="sop-body-sm-regular text-sop-neutral-gray-300">กำลังดำเนินการ…</p>
        ) : null}
        {error ? (
          <p className="sop-body-sm-regular text-sop-danger-500" role="alert">
            {getErrorMessage(error, 'ดำเนินการไม่สำเร็จ กรุณาลองใหม่')}
          </p>
        ) : null}
        {done && !error ? (
          <p className="sop-body-sm-regular text-sop-neutral-gray-200">
            ยกเลิกการรับอีเมลข่าวสารและโปรโมชันเรียบร้อยแล้ว
          </p>
        ) : null}
        {!loading && !done && !error ? (
          <Button
            type="button"
            variant="primary"
            onClick={() => {
              void unsubscribe({ variables: { token } })
                .then(() => setDone(true))
                .catch(() => undefined);
            }}
          >
            ยืนยันยกเลิกการรับข่าวสาร
          </Button>
        ) : null}
      </UnsubscribeCard>
    </main>
  );
}
