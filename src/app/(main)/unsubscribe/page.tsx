'use client';

import { useMutation } from '@apollo/client';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { AccountCard } from '@/components/molecules/account/AccountCard';
import { getErrorMessage } from '@/lib/errors/getErrorMessage';
import { UnsubscribeMarketingEmailDocument } from '@/lib/graphql/generated/graphql';

export default function UnsubscribePage() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [done, setDone] = useState(false);
  const [unsubscribe, { loading, error }] = useMutation(UnsubscribeMarketingEmailDocument);

  if (!token) {
    return (
      <main className="mx-auto max-w-lg px-4 py-12">
        <AccountCard title="ยกเลิกการรับข่าวสาร">
          <p className="sop-body-sm-regular text-sop-neutral-gray-300">
            ลิงก์นี้ไม่ถูกต้อง กรุณาใช้ลิงก์จากอีเมลที่คุณได้รับ
          </p>
        </AccountCard>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-lg px-4 py-12">
      <AccountCard title="ยกเลิกการรับข่าวสาร">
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
      </AccountCard>
    </main>
  );
}
