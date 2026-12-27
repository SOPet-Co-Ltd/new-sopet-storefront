import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { OrderTrackingPhoneVerifyForm } from './order-tracking-phone-verify-form';

describe('OrderTrackingPhoneVerifyForm', () => {
  it('disables submit until 4 digits are entered and submits cleaned digits', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<OrderTrackingPhoneVerifyForm orderNumber="261226A01" onSubmit={onSubmit} />);

    const submitButton = screen.getByRole('button', { name: 'ยืนยันและติดตามคำสั่งซื้อ' });
    expect(submitButton).toBeDisabled();

    await user.type(screen.getByTestId('order-tracking-phone-digit-1'), '5');
    await user.type(screen.getByTestId('order-tracking-phone-digit-2'), '6');
    await user.type(screen.getByTestId('order-tracking-phone-digit-3'), '7');
    expect(submitButton).toBeDisabled();

    await user.type(screen.getByTestId('order-tracking-phone-digit-4'), '8');
    expect(submitButton).toBeEnabled();

    await user.click(submitButton);
    expect(onSubmit).toHaveBeenCalledWith('5678');
  });

  it('supports pasting 4 digits and clears error on edit', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <OrderTrackingPhoneVerifyForm
        orderNumber="261226A01"
        errorMessage="ข้อมูลไม่ถูกต้อง"
        onSubmit={onSubmit}
      />,
    );

    expect(screen.getByTestId('order-tracking-verify-error')).toHaveTextContent('ข้อมูลไม่ถูกต้อง');

    const firstInput = screen.getByTestId('order-tracking-phone-digit-1');
    await user.click(firstInput);
    await user.paste('12ab34');

    expect(screen.queryByTestId('order-tracking-verify-error')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'ยืนยันและติดตามคำสั่งซื้อ' }));
    expect(onSubmit).toHaveBeenCalledWith('1234');
  });
});
