import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ThankYouAction } from './ThankYouAction';

vi.mock('@/hooks/useIsMobile', () => ({
  useIsMobile: () => false,
}));

describe('ThankYouAction', () => {
  it('guest signup copy has no question mark and the popup button uses the signup label', async () => {
    const user = userEvent.setup();

    render(<ThankYouAction isGuest orderNumber="ORD-1" />);

    expect(screen.getByRole('button', { name: 'เปิดหน้าต่างสมัครสมาชิก' })).toHaveTextContent(
      'สมัครสมาชิกกับ Sopet',
    );
    expect(screen.queryByText('สมัครสมาชิกกับ Sopet ?')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'เปิดหน้าต่างสมัครสมาชิก' }));

    expect(screen.getByRole('heading', { name: 'สมัครสมาชิก Sopet' })).toBeInTheDocument();
    expect(screen.queryByText('สมัครสมาชิก Sopet ?')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'ไปหน้าสมัครสมาชิก' })).toHaveTextContent(
      'กดเพื่อสมัครสมาชิกกับ Sopet',
    );
  });
});
