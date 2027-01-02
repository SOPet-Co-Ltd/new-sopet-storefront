'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { DeliveryTruckIcon } from '@/components/atoms/icons';

const EMPTY_ORDER_NUMBER_ERROR = 'กรุณากรอกเลขคำสั่งซื้อ';
const INVALID_CHARS_ORDER_NUMBER_ERROR =
  'เลขคำสั่งซื้อต้องประกอบด้วยตัวอักษรภาษาอังกฤษ ตัวเลข หรือเครื่องหมาย - เท่านั้น';
const INVALID_LENGTH_ORDER_NUMBER_ERROR = 'กรุณากรอกเลขคำสั่งซื้อให้ครบถ้วน (เช่น 261226A01)';

const ORDER_NUMBER_ALLOWED_CHARS = /^[A-Za-z0-9-]+$/;
const ORDER_NUMBER_MIN_LENGTH = 4;
const ORDER_NUMBER_MAX_LENGTH = 40;

export function validateOrderNumber(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return EMPTY_ORDER_NUMBER_ERROR;
  }
  if (!ORDER_NUMBER_ALLOWED_CHARS.test(trimmed)) {
    return INVALID_CHARS_ORDER_NUMBER_ERROR;
  }
  if (trimmed.length < ORDER_NUMBER_MIN_LENGTH || trimmed.length > ORDER_NUMBER_MAX_LENGTH) {
    return INVALID_LENGTH_ORDER_NUMBER_ERROR;
  }
  return null;
}

export function OrderTrackingLookupForm() {
  const router = useRouter();
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;

  const [orderNumber, setOrderNumber] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setOrderNumber(event.target.value);
    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationError = validateOrderNumber(orderNumber);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    router.push(`/track/${encodeURIComponent(orderNumber.trim())}`);
  };

  const describedBy = errorMessage ? `${hintId} ${errorId}` : hintId;

  return (
    <section
      className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-12"
      data-testid="order-tracking-lookup-form"
    >
      <div className="lg:col-span-7">
        <div className="inline-flex items-center gap-2 text-sop-primary-600">
          <DeliveryTruckIcon size={{ mobile: 20 }} color="#6E76EE" />
          <span className="sop-body-sm-medium">เช็คสถานะพัสดุ</span>
        </div>

        <h1 className="mt-3 sop-headline-sm-medium leading-[1.4] text-sop-neutral-gray-200 md:sop-headline-md-medium">
          ติดตามคำสั่งซื้อ
        </h1>
        <p className="mt-2 max-w-xl sop-body-md-regular leading-[1.6] text-sop-neutral-gray-300">
          กรอกเลขคำสั่งซื้อเพื่อดูสถานะการจัดส่งและเลขพัสดุได้ทันทีโดยไม่ต้องเข้าสู่ระบบ
        </p>

        <form onSubmit={handleSubmit} className="mt-8 max-w-lg space-y-5" noValidate>
          <div>
            <Input
              id={inputId}
              name="orderNumber"
              title="เลขคำสั่งซื้อ"
              size="lg"
              variant="bordered"
              state={errorMessage ? 'error' : 'default'}
              placeholder="เช่น 261226A01"
              value={orderNumber}
              onChange={handleChange}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              maxLength={ORDER_NUMBER_MAX_LENGTH}
              enterKeyHint="go"
              aria-invalid={errorMessage ? true : undefined}
              aria-describedby={describedBy}
              data-testid="order-tracking-order-number-input"
              className="h-12 bg-sop-base-white text-base"
            />
            <p
              id={hintId}
              className="mt-2 sop-body-xs-regular leading-[1.55] text-sop-neutral-gray-300"
            >
              ดูเลขคำสั่งซื้อได้จาก SMS ยืนยันคำสั่งซื้อ หรือหน้าขอบคุณหลังชำระเงิน
            </p>
            {errorMessage ? (
              <p
                id={errorId}
                role="alert"
                className="mt-1.5 sop-body-sm-regular leading-[1.55] text-sop-system-error-400"
                data-testid="order-tracking-lookup-error"
              >
                {errorMessage}
              </p>
            ) : null}
          </div>

          <Button type="submit" variant="primary" size="lg" fill className="h-12">
            ติดตามคำสั่งซื้อ
          </Button>
        </form>

        <div className="mt-8 max-w-lg border-t border-sop-neutral-grayalpha-200 pt-5">
          <p className="sop-body-sm-regular leading-[1.6] text-sop-neutral-gray-300">
            เข้าสู่ระบบแล้ว?{' '}
            <Link
              href="/user/orders"
              className="rounded-sm sop-body-sm-medium text-sop-primary-600 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sop-primary-500 focus-visible:ring-offset-2"
            >
              ดูประวัติคำสั่งซื้อ
            </Link>
          </p>
        </div>
      </div>

      <aside
        aria-label="ขั้นตอนและข้อมูลการจัดส่ง"
        className="rounded-sop-24px bg-sop-neutral-gray-500 px-6 py-7 lg:col-span-5 lg:mt-4 lg:px-7 lg:py-8"
      >
        <h2 className="sop-body-md-medium leading-[1.5] text-sop-neutral-gray-200">
          วิธีตรวจสอบสถานะ
        </h2>

        <ol className="mt-4 space-y-4">
          <li className="flex gap-3.5">
            <span
              aria-hidden
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sop-primary-600 sop-body-xs-medium text-sop-base-white"
            >
              1
            </span>
            <div>
              <p className="sop-body-sm-medium leading-[1.5] text-sop-neutral-gray-200">
                กรอกเลขคำสั่งซื้อ
              </p>
              <p className="mt-0.5 sop-body-xs-regular leading-[1.6] text-sop-neutral-gray-300">
                ใช้รหัสคำสั่งซื้อที่ได้รับหลังจากสั่งซื้อสำเร็จ
              </p>
            </div>
          </li>

          <li className="flex gap-3.5">
            <span
              aria-hidden
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sop-base-white sop-body-xs-medium text-sop-primary-600 ring-1 ring-sop-primary-200"
            >
              2
            </span>
            <div>
              <p className="sop-body-sm-medium leading-[1.5] text-sop-neutral-gray-200">
                ยืนยันเลขท้ายเบอร์โทรศัพท์ 4 ตัว
              </p>
              <p className="mt-0.5 sop-body-xs-regular leading-[1.6] text-sop-neutral-gray-300">
                กรอกเลขท้ายของเบอร์ที่ใช้สั่งซื้อเพื่อดูสถานะและเลขพัสดุ
              </p>
            </div>
          </li>
        </ol>

        <dl className="mt-7 space-y-3 border-t border-sop-neutral-grayalpha-200 pt-6">
          <div>
            <dt className="sop-body-xs-medium text-sop-neutral-gray-200">การจัดส่ง</dt>
            <dd className="mt-0.5 sop-body-xs-regular leading-[1.6] text-sop-neutral-gray-300">
              ไปรษณีย์ไทย EMS หรือ Flash Express ใช้เวลา 1–2 วันนับจากวันส่งมอบพัสดุ
            </dd>
          </div>
          <div>
            <dt className="sop-body-xs-medium text-sop-neutral-gray-200">เวลาตัดรอบ</dt>
            <dd className="mt-0.5 sop-body-xs-regular leading-[1.6] text-sop-neutral-gray-300">
              ช่วงเที่ยงถึงบ่ายโมงของแต่ละวัน (อาจขยับเล็กน้อยตามปริมาณออเดอร์)
            </dd>
          </div>
          <div>
            <dt className="sop-body-xs-medium text-sop-neutral-gray-200">หาเลขคำสั่งซื้อไม่เจอ</dt>
            <dd className="mt-0.5 sop-body-xs-regular leading-[1.6] text-sop-neutral-gray-300">
              ทัก LINE OA @sopet เพื่อให้แอดมินช่วยตรวจสอบ หรืออ่าน{' '}
              <Link
                href="/faq"
                className="rounded-sm text-sop-primary-600 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sop-primary-500 focus-visible:ring-offset-2"
              >
                คำถามที่พบบ่อย
              </Link>
            </dd>
          </div>
        </dl>
      </aside>
    </section>
  );
}
