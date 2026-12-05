import type { TypePolicies } from '@apollo/client';
import { shouldRejectStaleCartWrite } from '@/lib/cart/cartCacheGuard';

export const typePolicies: TypePolicies = {
  ProductType: {
    keyFields: ['id'],
  },
  CartType: {
    fields: {
      // The cart payload is the full line list, including an empty cart.
      items: {
        merge(existing, incoming) {
          // Field merges run before the query field policy. A stale Cart
          // response must not put removed lines back onto the current list
          // (iss-0076). A missing list means this write is a new object; the
          // query link has already replaced that payload with the cache.
          if (shouldRejectStaleCartWrite() && Array.isArray(existing)) {
            return existing;
          }
          return incoming;
        },
      },
    },
    merge(existing, incoming, { mergeObjects }) {
      if (shouldRejectStaleCartWrite()) {
        return existing ?? incoming;
      }
      return mergeObjects(existing, incoming);
    },
  },
  Query: {
    fields: {
      me: {
        merge: (_existing, incoming) => incoming,
      },
      cart: {
        merge(existing, incoming) {
          if (shouldRejectStaleCartWrite()) {
            return existing ?? incoming;
          }
          return incoming;
        },
      },
      // Parallel auto-apply / two store modals must not share one catalog slot.
      activeStorePromotions: {
        keyArgs: ['storeId'],
      },
      storeShippingOptions: {
        keyArgs: ['storeId'],
      },
      validatePromotion: {
        keyArgs: ['input'],
      },
    },
  },
};
