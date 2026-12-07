import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getSecondsUntilNextPoll,
  getStatusCheckCycleState,
  useStatusCheckCountdown,
} from '@/lib/hooks/useStatusCheckCountdown';
import { PAYMENT_STATUS_POLL_INTERVAL_MS } from '@/lib/hooks/usePayment';

const INTERVAL_MS = PAYMENT_STATUS_POLL_INTERVAL_MS;

describe('getSecondsUntilNextPoll', () => {
  it('counts down to 1 then wraps on poll without showing 0', () => {
    expect(getSecondsUntilNextPoll(INTERVAL_MS, 0)).toBe(5);
    expect(getSecondsUntilNextPoll(INTERVAL_MS, 1_000)).toBe(4);
    expect(getSecondsUntilNextPoll(INTERVAL_MS, 4_000)).toBe(1);
    expect(getSecondsUntilNextPoll(INTERVAL_MS, 4_999)).toBe(1);
  });
});

describe('getStatusCheckCycleState', () => {
  it('advances cycle ratio over the poll interval', () => {
    expect(getStatusCheckCycleState(INTERVAL_MS, 0, false).cycleElapsedRatio).toBe(0);
    expect(getStatusCheckCycleState(INTERVAL_MS, 2_500, false).cycleElapsedRatio).toBe(0.5);
    expect(getStatusCheckCycleState(INTERVAL_MS, 2_500, false).phase).toBe('fill');
  });

  it('shows one second per tick until the next backend poll', () => {
    expect(getStatusCheckCycleState(INTERVAL_MS, 0, false).secondsRemaining).toBe(5);
    expect(getStatusCheckCycleState(INTERVAL_MS, 2_400, false).secondsRemaining).toBe(3);
    expect(getStatusCheckCycleState(INTERVAL_MS, 3_200, false).secondsRemaining).toBe(2);
    expect(getStatusCheckCycleState(INTERVAL_MS, 4_200, false).secondsRemaining).toBe(1);
  });
});

describe('useStatusCheckCountdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2020-01-01T00:00:00.000Z'));
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('resets seconds after each poll interval', () => {
    const { result } = renderHook(() => useStatusCheckCountdown(INTERVAL_MS));

    expect(result.current.secondsRemaining).toBe(5);

    act(() => {
      vi.advanceTimersByTime(2_000);
    });
    expect(result.current.secondsRemaining).toBe(3);

    act(() => {
      vi.advanceTimersByTime(3_000);
    });
    expect(result.current.secondsRemaining).toBe(5);
  });

  it('uses reduced motion while keeping poll phase timing', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation(() => ({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );

    const { result } = renderHook(() => useStatusCheckCountdown(INTERVAL_MS));

    expect(result.current.reduceMotion).toBe(true);
  });
});
