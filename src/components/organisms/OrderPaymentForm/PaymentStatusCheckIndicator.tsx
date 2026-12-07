'use client';

import { useId } from 'react';
import { PAYMENT_STATUS_POLL_INTERVAL_MS } from '@/lib/hooks/usePayment';
import { useStatusCheckCountdown } from '@/lib/hooks/useStatusCheckCountdown';
import { cn } from '@/lib/utils';

const SIZE = 36;
const STROKE = 3;
const RADIUS = (SIZE - STROKE) / 2;
const CENTER = SIZE / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const ORBITER_RADIUS = 2.25;

function polarOnRing(degreesFromTopClockwise: number): { x: number; y: number } {
  const rad = ((degreesFromTopClockwise - 90) * Math.PI) / 180;
  return {
    x: CENTER + RADIUS * Math.cos(rad),
    y: CENTER + RADIUS * Math.sin(rad),
  };
}

/**
 * Custom payment status countdown: one clockwise lap per poll, gradient sweep + orbiter,
 * center digits synced to {@link useStatusCheckCountdown}.
 */
export function PaymentStatusCheckIndicator() {
  const gradientId = useId();
  const { secondsRemaining, cycleElapsedRatio, phase, reduceMotion } = useStatusCheckCountdown(
    PAYMENT_STATUS_POLL_INTERVAL_MS,
  );
  const pollSeconds = PAYMENT_STATUS_POLL_INTERVAL_MS / 1_000;

  const sweepDegrees = cycleElapsedRatio * 360;
  const arcLength = Math.max(0.001, cycleElapsedRatio * CIRCUMFERENCE);
  const orbiter = polarOnRing(sweepDegrees);
  const isFillPhase = phase === 'fill';

  return (
    <div
      className="relative shrink-0"
      style={{ width: SIZE, height: SIZE }}
      data-testid="payment-status-check-indicator"
    >
      <span className="sr-only">ระบบตรวจสอบสถานะการชำระเงินทุก {pollSeconds} วินาที</span>

      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="block" aria-hidden>
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop
              offset="0%"
              stopColor={
                isFillPhase ? 'var(--color-sop-primary-500)' : 'var(--color-sop-secondary-600)'
              }
            />
            <stop
              offset="100%"
              stopColor={
                isFillPhase ? 'var(--color-sop-primary-700)' : 'var(--color-sop-secondary-400)'
              }
            />
          </linearGradient>
        </defs>

        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          className="text-sop-neutral-grayalpha-200"
          stroke="currentColor"
        />

        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          strokeLinecap="round"
          stroke={`url(#${gradientId})`}
          strokeDasharray={`${arcLength} ${CIRCUMFERENCE}`}
          strokeDashoffset={0}
          transform={`rotate(-90 ${CENTER} ${CENTER})`}
          className={cn(!reduceMotion && 'motion-safe:opacity-95')}
          data-testid="payment-status-check-ring"
          data-phase={phase}
        />

        <circle
          cx={orbiter.x}
          cy={orbiter.y}
          r={ORBITER_RADIUS}
          fill={isFillPhase ? 'var(--color-sop-primary-600)' : 'var(--color-sop-secondary-600)'}
          className={cn(!reduceMotion && 'motion-safe:animate-payment-status-orbit-pulse')}
        />
      </svg>

      <span
        key={secondsRemaining}
        className={cn(
          'pointer-events-none absolute inset-0 flex items-center justify-center tabular-nums text-xs font-semibold',
          isFillPhase ? 'text-sop-primary-600' : 'text-sop-secondary-600',
          'motion-safe:animate-status-check-digit',
        )}
        aria-hidden
      >
        {secondsRemaining}
      </span>
    </div>
  );
}
