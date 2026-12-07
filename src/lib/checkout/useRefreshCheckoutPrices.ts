'use client';

import { useApolloClient } from '@apollo/client/react';
import { useCallback } from 'react';
import {
  loadBuyNowLivePrice,
  refreshDisplayedCheckoutPrices,
  type RefreshCheckoutPricesResult,
} from '@/lib/checkout/refreshCheckoutPrices';
import { useCheckoutCartSelection } from '@/lib/hooks/useCheckoutCartSelection';

/** iss-0080: current catalog price for the lines the customer is about to pay. */
export function useRefreshCheckoutPrices(): () => Promise<RefreshCheckoutPricesResult | null> {
  const client = useApolloClient();
  const { isBuyNow, selectedItems, refetch } = useCheckoutCartSelection();

  return useCallback(
    () =>
      refreshDisplayedCheckoutPrices({
        isBuyNow,
        selectedItems,
        refetchCart: refetch,
        loadBuyNowPrices: (payload) => loadBuyNowLivePrice(client, payload),
      }),
    [client, isBuyNow, refetch, selectedItems],
  );
}
