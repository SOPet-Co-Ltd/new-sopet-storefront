import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import UnsubscribePage from './page';

const unsubscribe = vi.fn(() => Promise.resolve({}));

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('token=abc'),
}));

vi.mock('@apollo/client/react', () => ({
  useMutation: () => [unsubscribe, { loading: false, error: undefined }],
}));

describe('UnsubscribePage', () => {
  it('waits for a click before unsubscribing', async () => {
    unsubscribe.mockClear();
    render(<UnsubscribePage />);

    expect(unsubscribe).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'ยืนยันยกเลิกการรับข่าวสาร' }));
    expect(unsubscribe).toHaveBeenCalledWith({ variables: { token: 'abc' } });
  });
});
