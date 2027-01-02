import type { Metadata } from 'next';
import { OrderTrackingLookupForm } from '@/components/order-tracking/order-tracking-lookup-form';

export const metadata: Metadata = {
  title: 'ติดตามคำสั่งซื้อ | Sopet',
  description:
    'ตรวจสอบสถานะคำสั่งซื้อและเลขพัสดุ Sopet ด้วยเลขคำสั่งซื้อและเลขท้าย 4 ตัวของเบอร์โทรศัพท์',
};

export default function TrackOrderPage() {
  return (
    <div className="mx-auto min-h-[70dvh] w-full max-w-5xl px-4 py-10 md:px-6 md:py-16">
      <OrderTrackingLookupForm />
    </div>
  );
}
