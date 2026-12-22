import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HomeWhySopetSection } from '@/components/sections/HomeWhySopetSection/HomeWhySopetSection';

describe('HomeWhySopetSection', () => {
  it('renders the section heading and four value cards', () => {
    render(<HomeWhySopetSection />);

    expect(
      screen.getByRole('heading', { level: 2, name: 'ทำไมต้องซื้อสินค้ากับ Sopet ?' }),
    ).toBeInTheDocument();

    expect(
      screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent),
    ).toEqual([
      'มั่นใจ ของแท้ 100%',
      'ราคาคุ้มค่า พร้อมส่งฟรี',
      'ปรึกษาสัตวแพทย์ส่วนตัว 24/7',
      'ชำระเงินสะดวก ครบทุกช่องทาง',
    ]);
    expect(
      screen.getByText(/อุ่นใจทุกเวลา กับบริการปรึกษาสัตวแพทย์ตลอด 24 ชั่วโมง/),
    ).toBeInTheDocument();
    expect(screen.getByText(/เลือกชำระได้ตามสะดวก ทั้ง QR Code, บัตรเครดิต/)).toBeInTheDocument();
    expect(
      screen.getByText(/สถาบันนวัตกรรมบูรณาการแห่งจุฬาลงกรณ์มหาวิทยาลัย \(CSII\)/),
    ).toBeInTheDocument();
    expect(screen.getByText(/รับโปรโมชันส่วนลดและบริการจัดส่งด่วนฟรี/)).toBeInTheDocument();
    expect(
      document.querySelectorAll('img[src*="/images/home/why-sopet/payment.webp"]').length,
    ).toBeGreaterThan(0);
  });

  it('lets the mobile payment artwork rise above the well like the other cards', () => {
    render(<HomeWhySopetSection />);

    const mobilePaymentFrame = [
      ...document.querySelectorAll('img[src*="/images/home/why-sopet/payment.webp"]'),
    ]
      .map((img) => img.closest('div.absolute'))
      .find((frame) => frame?.closest('.md\\:hidden'));

    expect(mobilePaymentFrame?.className).toMatch(/h-\[25\dpx\]/);
    expect(mobilePaymentFrame?.className).toMatch(/w-\[2[2-5]\dpx\]/);
    expect(mobilePaymentFrame?.className).toContain('bottom-0');
  });

  it('places decorative payment icons on the left and right of the artwork', () => {
    render(<HomeWhySopetSection />);

    expect(
      document.querySelectorAll('img[src*="/images/home/why-sopet/payment-qr.svg"]').length,
    ).toBeGreaterThan(0);
    expect(
      document.querySelectorAll('img[src*="/images/home/why-sopet/payment-card.svg"]').length,
    ).toBeGreaterThan(0);
  });
});
