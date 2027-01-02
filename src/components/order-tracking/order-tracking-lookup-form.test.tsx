import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OrderTrackingLookupForm } from './order-tracking-lookup-form';

const { mockPush } = vi.hoisted(() => ({
  mockPush: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

describe('OrderTrackingLookupForm', () => {
  beforeEach(() => {
    mockPush.mockReset();
  });

  it('shows validation error when submitting an empty or whitespace order number', async () => {
    const user = userEvent.setup();

    render(<OrderTrackingLookupForm />);

    await user.click(screen.getByRole('button', { name: 'ติดตามคำสั่งซื้อ' }));
    expect(screen.getByRole('alert')).toHaveTextContent('กรุณากรอกเลขคำสั่งซื้อ');
    expect(mockPush).not.toHaveBeenCalled();

    const input = screen.getByLabelText('เลขคำสั่งซื้อ');
    await user.type(input, '   ');
    await user.click(screen.getByRole('button', { name: 'ติดตามคำสั่งซื้อ' }));
    expect(screen.getByRole('alert')).toHaveTextContent('กรุณากรอกเลขคำสั่งซื้อ');
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('rejects order numbers that are too short before navigating', async () => {
    const user = userEvent.setup();

    render(<OrderTrackingLookupForm />);

    await user.type(screen.getByLabelText('เลขคำสั่งซื้อ'), '123');
    await user.click(screen.getByRole('button', { name: 'ติดตามคำสั่งซื้อ' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'กรุณากรอกเลขคำสั่งซื้อให้ครบถ้วน (เช่น 261226A01)',
    );
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('rejects order numbers with invalid characters or spaces before navigating', async () => {
    const user = userEvent.setup();

    render(<OrderTrackingLookupForm />);

    const input = screen.getByLabelText('เลขคำสั่งซื้อ');
    await user.type(input, '261226 A01');
    await user.click(screen.getByRole('button', { name: 'ติดตามคำสั่งซื้อ' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'เลขคำสั่งซื้อต้องประกอบด้วยตัวอักษรภาษาอังกฤษ ตัวเลข หรือเครื่องหมาย - เท่านั้น',
    );
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('trims valid daily and legacy order numbers and navigates to /track/[orderNumber]', async () => {
    const user = userEvent.setup();

    render(<OrderTrackingLookupForm />);

    const input = screen.getByLabelText('เลขคำสั่งซื้อ');
    await user.type(input, '  261226A01  ');
    await user.click(screen.getByRole('button', { name: 'ติดตามคำสั่งซื้อ' }));

    expect(mockPush).toHaveBeenCalledWith('/track/261226A01');

    await user.clear(input);
    await user.type(input, 'ORD-SEED-001');
    await user.click(screen.getByRole('button', { name: 'ติดตามคำสั่งซื้อ' }));

    expect(mockPush).toHaveBeenCalledWith('/track/ORD-SEED-001');
    expect(mockPush).toHaveBeenCalledTimes(2);
  });

  it('clears the validation error once the user types again', async () => {
    const user = userEvent.setup();

    render(<OrderTrackingLookupForm />);

    await user.click(screen.getByRole('button', { name: 'ติดตามคำสั่งซื้อ' }));
    expect(screen.getByRole('alert')).toBeInTheDocument();

    await user.type(screen.getByLabelText('เลขคำสั่งซื้อ'), '261226A01');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('links logged-in users to their order history page and help FAQ', () => {
    render(<OrderTrackingLookupForm />);

    expect(screen.getByRole('link', { name: 'ดูประวัติคำสั่งซื้อ' })).toHaveAttribute(
      'href',
      '/user/orders',
    );
    expect(screen.getByRole('link', { name: 'คำถามที่พบบ่อย' })).toHaveAttribute('href', '/faq');
  });
});
