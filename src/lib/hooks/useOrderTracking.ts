'use client';

import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { useQuery } from '@apollo/client/react';
import { OrderTrackingDocument, type OrderTrackingQuery } from '@/lib/graphql/generated/graphql';

export type OrderTrackingQueryState =
  | { status: 'awaiting-verification' }
  | { status: 'loading' }
  | { status: 'success'; data: OrderTrackingQuery['orderTracking'] }
  | { status: 'verification-failed' }
  | { status: 'rate-limited' }
  | { status: 'not-found' }
  | { status: 'error'; error: Error };

export type UseOrderTrackingResult = {
  orderNumber: string;
  queryState: OrderTrackingQueryState;
  refetch: () => void;
};

export function normalizePhoneLast4(value: string | undefined): string {
  return (value ?? '').replace(/\D/g, '').slice(0, 4);
}

export function isValidPhoneLast4(value: string): boolean {
  return /^\d{4}$/.test(value);
}

function toHookError(error: unknown): Error {
  if (error instanceof Error) {
    return error;
  }
  return new Error(String(error));
}

function isOrderNotFoundError(error: unknown): boolean {
  if (!CombinedGraphQLErrors.is(error)) {
    return false;
  }

  return error.errors.some((graphError) => graphError.extensions?.code === 'ORDER_NOT_FOUND');
}

function isRateLimitedError(error: unknown): boolean {
  if (CombinedGraphQLErrors.is(error)) {
    return error.errors.some(
      (graphError) =>
        graphError.extensions?.code === 'TOO_MANY_REQUESTS' ||
        /throttl|too many requests/i.test(graphError.message),
    );
  }

  if (error && typeof error === 'object' && 'statusCode' in error) {
    return (error as { statusCode?: unknown }).statusCode === 429;
  }

  return false;
}

export function classifyOrderTrackingQueryState(input: {
  hasOrderNumber: boolean;
  hasValidPhoneLast4: boolean;
  loading: boolean;
  error: unknown;
  data: OrderTrackingQuery['orderTracking'] | undefined;
}): OrderTrackingQueryState {
  const { hasOrderNumber, hasValidPhoneLast4, loading, error, data } = input;

  if (!hasOrderNumber) {
    return { status: 'not-found' };
  }

  if (!hasValidPhoneLast4) {
    return { status: 'awaiting-verification' };
  }

  if (loading) {
    return { status: 'loading' };
  }

  if (data) {
    return { status: 'success', data };
  }

  if (error) {
    if (isOrderNotFoundError(error)) {
      return { status: 'verification-failed' };
    }

    if (isRateLimitedError(error)) {
      return { status: 'rate-limited' };
    }

    return { status: 'error', error: toHookError(error) };
  }

  return { status: 'verification-failed' };
}

export function useOrderTracking(
  orderNumber: string | undefined,
  phoneLast4: string | undefined,
): UseOrderTrackingResult {
  const trimmedOrderNumber = orderNumber?.trim() ?? '';
  const normalizedPhoneLast4 = normalizePhoneLast4(phoneLast4);
  const hasOrderNumber = Boolean(trimmedOrderNumber);
  const hasValidPhoneLast4 = isValidPhoneLast4(normalizedPhoneLast4);
  const shouldSkip = !hasOrderNumber || !hasValidPhoneLast4;

  const { data, loading, error, refetch } = useQuery(OrderTrackingDocument, {
    variables: { orderNumber: trimmedOrderNumber, phoneLast4: normalizedPhoneLast4 },
    skip: shouldSkip,
    fetchPolicy: 'network-only',
    notifyOnNetworkStatusChange: true,
  });

  return {
    orderNumber: trimmedOrderNumber,
    queryState: classifyOrderTrackingQueryState({
      hasOrderNumber,
      hasValidPhoneLast4,
      loading,
      error,
      data: data?.orderTracking,
    }),
    refetch: () => {
      void refetch();
    },
  };
}
