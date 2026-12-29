'use client';

import { Button } from '@/components/atoms/Button';
import { isAllowed3dsAuthorizeUri } from '@/lib/payment/authorizeUri';
import { markPayment3dsAutoRedirect } from './Payment3dsAutoRedirect';

export type PaymentManual3dsLinkProps = {
  authorizeUri: string;
  /** After-return secondary label; compact = same-tab fallback on redirecting screen */
  variant?: 'primary' | 'secondary' | 'compact';
  /** When set, manual navigate writes the one-shot 3DS gate before leaving the page */
  paymentId?: string;
};

const BLOCKED_COPY =
  'ไม่สามารถเปิดลิงก์ยืนยันการชำระเงินได้อย่างปลอดภัย กรุณากดตรวจสอบสถานะหรือเปลี่ยนวิธีชำระเงิน';

function navigateSameTab(authorizeUri: string, paymentId?: string): void {
  if (!isAllowed3dsAuthorizeUri(authorizeUri)) {
    return;
  }
  if (paymentId) {
    markPayment3dsAutoRedirect(paymentId, authorizeUri);
  }
  window.location.href = authorizeUri;
}

export function PaymentManual3dsLink({
  authorizeUri,
  variant = 'primary',
  paymentId,
}: PaymentManual3dsLinkProps) {
  const allowed = isAllowed3dsAuthorizeUri(authorizeUri);

  if (!allowed) {
    if (variant === 'secondary' || variant === 'compact') {
      return (
        <p className="text-sm text-gray-600" role="status">
          {BLOCKED_COPY}
        </p>
      );
    }

    return (
      <div className="flex flex-col items-center gap-4 p-6 text-center">
        <p className="text-sm text-gray-600" role="status">
          {BLOCKED_COPY}
        </p>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <Button
        type="button"
        variant="primary"
        className="mt-4 w-full max-w-xs"
        onClick={() => navigateSameTab(authorizeUri, paymentId)}
      >
        ไปชำระเงิน
      </Button>
    );
  }

  if (variant === 'secondary') {
    return (
      <a
        href={authorizeUri}
        className="text-sm text-sop-secondary-500 underline underline-offset-4"
        rel="noopener noreferrer"
        onClick={() => {
          if (paymentId) {
            markPayment3dsAutoRedirect(paymentId, authorizeUri);
          }
        }}
      >
        เปิดหน้ายืนยันธนาคารอีกครั้ง
      </a>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 p-6 text-center">
      <p className="text-sm text-gray-600">
        กรุณากดปุ่มด้านล่างเพื่อไปยังหน้าชำระเงินของผู้ให้บริการ
      </p>
      <Button
        type="button"
        variant="primary"
        className="w-full max-w-xs"
        onClick={() => navigateSameTab(authorizeUri, paymentId)}
      >
        ไปชำระเงิน
      </Button>
      <a
        href={authorizeUri}
        className="text-sm text-sop-secondary-500 underline underline-offset-4"
        rel="noopener noreferrer"
        onClick={() => {
          if (paymentId) {
            markPayment3dsAutoRedirect(paymentId, authorizeUri);
          }
        }}
      >
        เปิดลิงก์ชำระเงิน
      </a>
    </div>
  );
}
