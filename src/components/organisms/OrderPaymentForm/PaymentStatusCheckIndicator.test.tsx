import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PaymentStatusCheckIndicator } from '@/components/organisms/OrderPaymentForm/PaymentStatusCheckIndicator';

const hookState = vi.hoisted(() => ({
  secondsRemaining: 2,
  cycleElapsedRatio: 0.25,
  phase: 'drain' as const,
  reduceMotion: false,
}));

vi.mock('@/lib/hooks/useStatusCheckCountdown', () => ({
  useStatusCheckCountdown: () => hookState,
}));

describe('PaymentStatusCheckIndicator', () => {
  beforeEach(() => {
    hookState.secondsRemaining = 2;
    hookState.cycleElapsedRatio = 0.25;
    hookState.phase = 'drain';
    hookState.reduceMotion = false;
  });

  it('renders sweep ring, orbiter, and second digit', () => {
    render(<PaymentStatusCheckIndicator />);

    expect(screen.getByTestId('payment-status-check-indicator')).toBeInTheDocument();
    expect(screen.getByTestId('payment-status-check-ring')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('lengthens sweep arc as cycle elapses', () => {
    hookState.cycleElapsedRatio = 0.5;

    render(<PaymentStatusCheckIndicator />);

    const ring = screen.getByTestId('payment-status-check-ring');
    const circumference = 2 * Math.PI * ((36 - 3) / 2);
    expect(ring.getAttribute('stroke-dasharray')?.split(' ')[0]).toBe(String(circumference * 0.5));
  });

  it('marks fill phase on the ring', () => {
    hookState.phase = 'fill';

    render(<PaymentStatusCheckIndicator />);

    expect(screen.getByTestId('payment-status-check-ring')).toHaveAttribute('data-phase', 'fill');
  });
});
