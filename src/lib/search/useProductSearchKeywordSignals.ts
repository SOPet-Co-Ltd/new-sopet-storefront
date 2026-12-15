'use client';

import { useEffect, useMemo, useRef } from 'react';
import { readListingSearchQueryFromParams } from '@/lib/search/listingSearchQuery';
import { consumePendingZeroResultSearchQuery } from '@/lib/search/pendingZeroResultQuery';
import { recordSearchKeywordSignal } from '@/lib/search/recordSearchKeywordSignal';

export function useProductSearchKeywordSignals(
  productId: string | undefined,
  variantSearchParams?: Record<string, string | string[] | undefined>,
): { listingSearchQuery: string | null; recordAddToCartFromSearch: () => void } {
  const listingSearchQuery = useMemo(
    () => readListingSearchQueryFromParams(variantSearchParams),
    [variantSearchParams],
  );
  const recordedViewRef = useRef(false);

  useEffect(() => {
    if (!productId || recordedViewRef.current) {
      return;
    }

    const queryFromUrl = listingSearchQuery;
    const queryFromZeroResult = queryFromUrl ? null : consumePendingZeroResultSearchQuery();
    const query = queryFromUrl ?? queryFromZeroResult;
    if (!query) {
      return;
    }

    recordedViewRef.current = true;
    void recordSearchKeywordSignal({
      productId,
      query,
      source: queryFromUrl ? 'product_view' : 'zero_result_followup',
    });
  }, [productId, listingSearchQuery]);

  const recordAddToCartFromSearch = () => {
    if (!productId || !listingSearchQuery) {
      return;
    }
    void recordSearchKeywordSignal({
      productId,
      query: listingSearchQuery,
      source: 'add_to_cart',
    });
  };

  return { listingSearchQuery, recordAddToCartFromSearch };
}
