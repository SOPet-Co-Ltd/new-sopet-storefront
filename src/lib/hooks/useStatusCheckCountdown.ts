'use client';

import { useEffect, useState } from 'react';

export type StatusCheckCyclePhase = 'drain' | 'fill';

export type StatusCheckCycleState = {
  secondsRemaining: number;
  /** Elapsed fraction of the current poll interval (0 → 1, resets each cycle). */
  cycleElapsedRatio: number;
  phase: StatusCheckCyclePhase;
  reduceMotion: boolean;
};

const TICK_MS = 100;
const TICK_MS_REDUCED = 1_000;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Seconds until the next HTTP poll (1…N; never 0 — last second stays at 1 until the refetch). */
export function getSecondsUntilNextPoll(intervalMs: number, elapsedInCycle: number): number {
  const remainingMs = elapsedInCycle === 0 ? intervalMs : intervalMs - elapsedInCycle;
  return Math.max(1, Math.ceil(remainingMs / 1_000));
}

/** Exported for unit tests. */
export function getStatusCheckCycleState(
  intervalMs: number,
  nowMs: number,
  reduceMotion: boolean,
): StatusCheckCycleState {
  const elapsedInCycle = nowMs % intervalMs;
  const cycleElapsedRatio = elapsedInCycle / intervalMs;
  const halfInterval = intervalMs / 2;
  const isDrainHalf = elapsedInCycle < halfInterval;
  const phase: StatusCheckCyclePhase = isDrainHalf ? 'drain' : 'fill';
  const secondsRemaining = getSecondsUntilNextPoll(intervalMs, elapsedInCycle);

  return {
    secondsRemaining,
    cycleElapsedRatio,
    phase,
    reduceMotion,
  };
}

/**
 * UI countdown aligned to a fixed poll interval (e.g. Apollo startPolling).
 * Each interval: sweep 0→1; center digit counts down each second (down to 1, then resets on poll).
 */
export function useStatusCheckCountdown(intervalMs: number): StatusCheckCycleState {
  const [reduceMotion, setReduceMotion] = useState(prefersReducedMotion);

  const [state, setState] = useState<StatusCheckCycleState>(() =>
    getStatusCheckCycleState(intervalMs, Date.now(), prefersReducedMotion()),
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionPreferenceChange = () => {
      setReduceMotion(mediaQuery.matches);
    };
    onMotionPreferenceChange();
    mediaQuery.addEventListener('change', onMotionPreferenceChange);
    return () => mediaQuery.removeEventListener('change', onMotionPreferenceChange);
  }, []);

  useEffect(() => {
    const tick = () => {
      setState(getStatusCheckCycleState(intervalMs, Date.now(), reduceMotion));
    };

    tick();
    const tickIntervalMs = reduceMotion ? TICK_MS_REDUCED : TICK_MS;
    const intervalId = window.setInterval(tick, tickIntervalMs);
    return () => window.clearInterval(intervalId);
  }, [intervalMs, reduceMotion]);

  return state;
}
