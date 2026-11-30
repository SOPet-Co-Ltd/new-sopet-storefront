'use client';

import { type RefObject, useEffect, useState } from 'react';

const DEFAULT_ROOT_MARGIN = '0px 0px -72px 0px';

type UseElementInViewOptions = {
  enabled?: boolean;
  rootMargin?: string;
};

/**
 * Tracks whether `ref` intersects the viewport. When disabled or ref is missing, returns `true`
 * so callers do not treat off-screen as the default (SSR / desktop).
 */
export function useElementInView(
  ref: RefObject<HTMLElement | null> | undefined,
  options?: UseElementInViewOptions,
): boolean {
  const enabled = options?.enabled ?? true;
  const rootMargin = options?.rootMargin ?? DEFAULT_ROOT_MARGIN;

  const [isInView, setIsInView] = useState(true);

  useEffect(() => {
    if (!enabled || !ref?.current || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const element = ref.current;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setIsInView(entry.isIntersecting);
      },
      {
        rootMargin,
        threshold: [0, 0.01],
      },
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [enabled, ref, rootMargin]);

  if (!enabled || !ref) {
    return true;
  }

  return isInView;
}
