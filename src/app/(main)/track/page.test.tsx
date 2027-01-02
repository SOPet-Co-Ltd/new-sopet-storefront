import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import TrackOrderPage from './page';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

describe('TrackOrderPage', () => {
  it('renders the order tracking lookup form', () => {
    render(<TrackOrderPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'ติดตามคำสั่งซื้อ' })).toBeInTheDocument();
    expect(screen.getByLabelText('เลขคำสั่งซื้อ')).toBeInTheDocument();
  });
});
