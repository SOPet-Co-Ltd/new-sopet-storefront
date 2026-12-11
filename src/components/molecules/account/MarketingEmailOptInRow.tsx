'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { useProfile } from '@/lib/hooks/useProfile';
import { getErrorMessage } from '@/lib/errors/getErrorMessage';

type MarketingEmailOptInRowProps = {
  hasEmail: boolean;
  initialOptIn: boolean;
};

export function MarketingEmailOptInRow({ hasEmail, initialOptIn }: MarketingEmailOptInRowProps) {
  const { updateProfile, updating } = useProfile();
  const [optIn, setOptIn] = useState(initialOptIn);
  const [error, setError] = useState<string | null>(null);

  const handleChange = async (checked: boolean) => {
    const previous = optIn;
    setError(null);
    setOptIn(checked);
    try {
      const result = await updateProfile({ marketingEmailOptIn: checked });
      if (result?.marketingEmailOptIn !== undefined) {
        setOptIn(result.marketingEmailOptIn);
      }
    } catch (err) {
      setOptIn(previous);
      setError(getErrorMessage(err, 'บันทึกไม่สำเร็จ'));
    }
  };

  return (
    <div className="rounded-sop-12px border border-sop-neutral-grayalpha-200 bg-sop-base-white p-5">
      <label
        className={cn(
          'flex cursor-pointer items-start gap-3',
          (!hasEmail || updating) && 'cursor-not-allowed opacity-60',
        )}
      >
        <input
          type="checkbox"
          className="mt-1 h-4 w-4 rounded border-sop-neutral-grayalpha-300"
          checked={optIn}
          disabled={!hasEmail || updating}
          onChange={(e) => void handleChange(e.target.checked)}
        />
        <span>
          <span className="block sop-body-sm-medium text-sop-neutral-gray-200">
            รับข่าวสารและโปรโมชันทางอีเมล
          </span>
          <span className="mt-1 block sop-body-xs-regular text-sop-neutral-gray-400">
            {hasEmail
              ? 'รับข้อเสนอและข่าวสารจาก Sopet ตามอีเมลในบัญชีของคุณ'
              : 'เพิ่มอีเมลในช่องทางติดต่อก่อนจึงจะสมัครรับข่าวสารได้'}
          </span>
        </span>
      </label>
      {error ? (
        <p className="mt-2 sop-body-xs-regular text-sop-danger-500" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
