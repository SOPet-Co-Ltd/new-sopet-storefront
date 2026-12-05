import { ApolloLink, type ApolloCache, type OperationVariables } from '@apollo/client';
import { map } from 'rxjs';
import { armStaleCartRejection, getCartEpoch } from '@/lib/cart/cartCacheGuard';
import { CartDocument, type CartQuery } from '@/lib/graphql/generated/graphql';

/**
 * Replaces a Cart payload that was in flight across a newer local edit with
 * the cart already in the cache. Apollo builds that payload onto a fresh
 * object, so a field merge cannot see the lines the shopper just removed
 * (iss-0076). Mutation results are applied explicitly and skip this check.
 */
export function createCartQueryGuardLink(cache?: ApolloCache): ApolloLink {
  return new ApolloLink((operation, forward) => {
    if (operation.operationName !== 'Cart') {
      return forward(operation);
    }

    const epochAtStart = getCartEpoch();
    return forward(operation).pipe(
      map((result) => {
        if (getCartEpoch() === epochAtStart) {
          return result;
        }

        const current = readCurrentCart(cache, operation.variables);
        if (current) {
          return { data: current };
        }

        armStaleCartRejection();
        return result;
      }),
    );
  });
}

function readCurrentCart(
  cache: ApolloCache | undefined,
  variables: OperationVariables,
): CartQuery | null {
  if (!cache) return null;
  try {
    return cache.readQuery<CartQuery>({
      query: CartDocument,
      variables,
    });
  } catch {
    return null;
  }
}
