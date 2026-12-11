import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MarketingEmailOptInRow } from './MarketingEmailOptInRow';

const updateProfile = vi.fn();

vi.mock('@/lib/hooks/useProfile', () => ({
  useProfile: () => ({ updateProfile, updating: false }),
}));

describe('MarketingEmailOptInRow', () => {
  it('disables checkbox when customer has no email', () => {
    render(<MarketingEmailOptInRow hasEmail={false} initialOptIn={false} />);
    expect(screen.getByRole('checkbox')).toBeDisabled();
  });

  it('calls updateProfile when toggled', async () => {
    updateProfile.mockResolvedValue({ marketingEmailOptIn: true });
    render(<MarketingEmailOptInRow hasEmail initialOptIn={false} />);
    await userEvent.click(screen.getByRole('checkbox'));
    expect(updateProfile).toHaveBeenCalledWith({ marketingEmailOptIn: true });
  });

  it('keeps a saved opt-in when a later change fails', async () => {
    updateProfile
      .mockResolvedValueOnce({ marketingEmailOptIn: true })
      .mockRejectedValueOnce(new Error('fail'));
    render(<MarketingEmailOptInRow hasEmail initialOptIn={false} />);
    const checkbox = screen.getByRole('checkbox');

    await userEvent.click(checkbox);
    await waitFor(() => expect(checkbox).toBeChecked());

    await userEvent.click(checkbox);
    await waitFor(() => expect(checkbox).toBeChecked());
    expect(screen.getByRole('alert')).toHaveTextContent('บันทึกไม่สำเร็จ');
  });
});
