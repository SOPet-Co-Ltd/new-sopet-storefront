'use client';

import { useCallback, useId, useRef, useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { LockSimpleIcon, ShieldCheckIcon } from '@/components/atoms/icons';
import { cn } from '@/lib/utils';

const PHONE_LAST_4_LENGTH = 4;

type OrderTrackingPhoneVerifyFormProps = {
  orderNumber: string;
  isSubmitting?: boolean;
  errorMessage?: string | null;
  onSubmit: (phoneLast4: string) => void;
};

function sanitizeDigits(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, PHONE_LAST_4_LENGTH);
}

function getDigitAt(value: string, index: number): string {
  return value[index] ?? '';
}

export function OrderTrackingPhoneVerifyForm({
  orderNumber,
  isSubmitting = false,
  errorMessage = null,
  onSubmit,
}: OrderTrackingPhoneVerifyFormProps) {
  const [digits, setDigits] = useState('');
  const [hasLocalEditSinceError, setHasLocalEditSinceError] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const groupId = useId();
  const errorId = `${groupId}-error`;

  const visibleError = hasLocalEditSinceError ? null : errorMessage;
  const isComplete = digits.length === PHONE_LAST_4_LENGTH;

  const focusInput = useCallback((index: number) => {
    const target = inputRefs.current[index];
    if (!target) return;
    target.focus();
    target.select();
  }, []);

  const applyValue = useCallback((nextRaw: string) => {
    setDigits(sanitizeDigits(nextRaw));
    setHasLocalEditSinceError(true);
  }, []);

  const handleChange = (index: number, raw: string) => {
    const nextDigits = raw.replace(/\D/g, '');
    if (!nextDigits) return;

    if (nextDigits.length > 1) {
      const merged = (
        digits.slice(0, index) +
        nextDigits +
        digits.slice(index + nextDigits.length)
      ).slice(0, PHONE_LAST_4_LENGTH);
      applyValue(merged);
      focusInput(Math.min(index + nextDigits.length, PHONE_LAST_4_LENGTH) - 1);
      return;
    }

    const digit = nextDigits.slice(-1);
    const merged = (digits.slice(0, index) + digit + digits.slice(index + 1)).slice(
      0,
      PHONE_LAST_4_LENGTH,
    );
    applyValue(merged);

    if (index < PHONE_LAST_4_LENGTH - 1) {
      focusInput(index + 1);
    }
  };

  const handleKeyDown = (index: number, event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace') {
      event.preventDefault();

      const currentDigit = getDigitAt(digits, index);
      if (currentDigit) {
        applyValue(digits.slice(0, index) + digits.slice(index + 1));
        focusInput(index);
        return;
      }

      if (index > 0) {
        const prevIndex = index - 1;
        applyValue(digits.slice(0, prevIndex) + digits.slice(prevIndex + 1));
        focusInput(prevIndex);
      }
      return;
    }

    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      focusInput(index - 1);
      return;
    }

    if (event.key === 'ArrowRight' && index < PHONE_LAST_4_LENGTH - 1) {
      event.preventDefault();
      focusInput(index + 1);
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = sanitizeDigits(event.clipboardData.getData('text'));
    if (!pasted) return;

    applyValue(pasted);
    focusInput(Math.min(pasted.length, PHONE_LAST_4_LENGTH) - 1);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isComplete || isSubmitting) return;
    setHasLocalEditSinceError(false);
    onSubmit(digits);
  };

  return (
    <article
      className="mx-auto w-full max-w-lg overflow-hidden rounded-sop-24px border border-sop-neutral-grayalpha-200 bg-sop-base-white shadow-md"
      data-testid="order-tracking-verify-form"
    >
      <header className="relative overflow-hidden bg-gradient-to-br from-sop-primary-200 via-sop-primary-100 to-sop-base-white px-6 pb-6 pt-8 md:px-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-sop-primary-300/30"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-12 left-1/3 h-24 w-24 rounded-full bg-sop-secondary-200/20"
        />

        <div className="relative flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-sop-16 bg-sop-base-white shadow-sm">
            <ShieldCheckIcon size={{ mobile: 28 }} color="#6E76EE" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="sop-body-sm-medium text-sop-primary-600">ติดตามคำสั่งซื้อ</p>
            <p className="mt-1 break-all sop-headline-xs-medium text-sop-neutral-gray-200 md:sop-headline-sm-medium">
              {orderNumber}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-sop-primary-200 bg-sop-base-white/80 px-3 py-1 sop-body-xs-medium text-sop-primary-600">
            <LockSimpleIcon size={{ mobile: 14 }} color="#6E76EE" />
            ยืนยันตัวตน
          </span>
        </div>
      </header>

      <div className="px-6 pb-8 pt-6 md:px-8">
        <div className="mb-6 text-center">
          <h1 className="sop-headline-xs-medium text-sop-neutral-gray-200 md:sop-headline-sm-medium">
            ยืนยันเบอร์โทรศัพท์เพื่อติดตามคำสั่งซื้อ
          </h1>
          <p className="mt-1.5 sop-body-sm-regular text-sop-neutral-gray-400">
            กรุณากรอกเลขท้าย 4 ตัวของเบอร์โทรศัพท์ที่ใช้สั่งซื้อ
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <div className="rounded-sop-16 border border-sop-primary-200/70 bg-sop-primary-50/50 px-4 py-6">
            <div
              id={groupId}
              className="flex items-start justify-center gap-3"
              role="group"
              aria-label="เลขท้าย 4 ตัวของเบอร์โทรศัพท์"
              aria-describedby={visibleError ? errorId : undefined}
            >
              {Array.from({ length: PHONE_LAST_4_LENGTH }, (_, index) => (
                <input
                  key={index}
                  ref={(element) => {
                    inputRefs.current[index] = element;
                  }}
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint={index < PHONE_LAST_4_LENGTH - 1 ? 'next' : 'done'}
                  disabled={isSubmitting}
                  aria-label={`เลขท้ายเบอร์โทรศัพท์ หลักที่ ${index + 1} จาก ${PHONE_LAST_4_LENGTH}`}
                  aria-invalid={visibleError ? true : undefined}
                  data-testid={`order-tracking-phone-digit-${index + 1}`}
                  value={getDigitAt(digits, index)}
                  onChange={(event) => handleChange(index, event.target.value)}
                  onKeyDown={(event) => handleKeyDown(index, event)}
                  onPaste={handlePaste}
                  onFocus={(event) => event.target.select()}
                  className={cn(
                    'h-14 min-h-14 w-14 rounded-sop-12 border bg-sop-base-white text-center sop-headline-sm-medium text-sop-neutral-gray-200 shadow-xs',
                    'transition-all duration-150 touch-manipulation',
                    'focus:border-sop-primary-500 focus:outline-none focus:ring-2 focus:ring-sop-primary-200',
                    visibleError
                      ? 'border-sop-system-error-400 ring-1 ring-sop-system-error-400'
                      : 'border-sop-neutral-grayalpha-400',
                    isSubmitting && 'cursor-not-allowed opacity-40',
                  )}
                />
              ))}
            </div>

            {visibleError ? (
              <p
                id={errorId}
                role="alert"
                className="mt-4 text-center sop-body-sm-regular text-sop-system-error-400"
                data-testid="order-tracking-verify-error"
              >
                {visibleError}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fill
            disabled={!isComplete || isSubmitting}
            loading={isSubmitting}
          >
            ยืนยันและติดตามคำสั่งซื้อ
          </Button>
        </form>
      </div>
    </article>
  );
}
