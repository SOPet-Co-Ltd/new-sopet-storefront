/**
 * After logout the navbar badge must drop the signed-in cart. The Cart query
 * is keyed by guest session id, so cache-first keeps the customer cart unless
 * logout writes an empty cart and refetches.
 */
import { ApolloClient, ApolloLink, InMemoryCache } from '@apollo/client';
import { ApolloProvider } from '@apollo/client/react';
import { act, render, screen } from '@testing-library/react';
import { useEffect, useState } from 'react';
import { Observable } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { typePolicies } from '@/lib/graphql/cachePolicies';
import { fragmentRegistry } from '@/lib/graphql/fragmentRegistry';
import { CartProvider, useCart } from '@/lib/providers/CartProvider';

const { auth } = vi.hoisted(() => ({ auth: { isAuthenticated: true } }));

vi.mock('@/lib/hooks/useAuth', () => ({
  useAuth: () => ({
    customer: auth.isAuthenticated ? { id: 'customer-1' } : null,
    isAuthenticated: auth.isAuthenticated,
    isLoading: false,
    pendingDeletion: false,
    sendOtp: vi.fn(),
    verifyOtp: vi.fn(),
    reactivateAccount: vi.fn(),
    logout: vi.fn(),
  }),
}));

const SESSION_ID = 'a1b2c3d4-e5f6-4789-a012-3456789abcde';

vi.mock('@/lib/session', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/session')>();
  return {
    ...actual,
    ensureSessionId: vi.fn(() => SESSION_ID),
    getSessionId: vi.fn(() => SESSION_ID),
    hydrateSessionId: vi.fn(async () => SESSION_ID),
  };
});

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), custom: vi.fn(), dismiss: vi.fn(), warning: vi.fn() },
}));

type PendingOperation = {
  operationName: string;
  respond: (data: Record<string, unknown>) => void;
};

function createHarness() {
  const pending: PendingOperation[] = [];
  const link = new ApolloLink(
    (operation) =>
      new Observable((observer) => {
        pending.push({
          operationName: operation.operationName ?? 'unknown',
          respond: (data) => {
            observer.next({ data });
            observer.complete();
          },
        });
      }),
  );
  const client = new ApolloClient({
    link,
    cache: new InMemoryCache({ typePolicies, fragments: fragmentRegistry }),
  });
  const takePending = (operationName: string): PendingOperation => {
    const index = pending.findIndex((entry) => entry.operationName === operationName);
    if (index === -1) throw new Error(`No pending ${operationName}`);
    return pending.splice(index, 1)[0]!;
  };
  return { client, takePending };
}

function cartWithCount(count: number) {
  return {
    __typename: 'CartType',
    id: count === 0 ? 'guest' : 'customer-cart',
    sessionId: SESSION_ID,
    customerId: count === 0 ? null : 'customer-1',
    items: Array.from({ length: count }, (_, index) => ({
      __typename: 'CartItemType',
      id: `item-${index}`,
      quantity: 1,
      variantId: `variant-${index}`,
      productVariant: {
        __typename: 'ProductVariantType',
        id: `variant-${index}`,
        price: 100,
        compareAtPrice: null,
        sku: `SKU-${index}`,
        stockQuantity: 10,
        optionsJson: null,
        product: {
          __typename: 'ProductType',
          id: `product-${index}`,
          name: `Product ${index}`,
          slug: `product-${index}`,
          storeId: 'store-1',
          thumbnailUrl: null,
          compareAtPrice: null,
          store: {
            __typename: 'StoreType',
            id: 'store-1',
            name: 'Store',
            slug: 'store',
          },
        },
      },
    })),
    warnings: [],
  };
}

function Probe() {
  const { itemCount } = useCart();
  return <div data-testid="count">{itemCount}</div>;
}

function Harness({ client }: { client: ApolloClient }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    (window as unknown as { __tickCart?: () => void }).__tickCart = () => setTick((n) => n + 1);
    return () => {
      delete (window as unknown as { __tickCart?: () => void }).__tickCart;
    };
  }, []);
  return (
    <ApolloProvider client={client}>
      <CartProvider>
        <Probe />
      </CartProvider>
    </ApolloProvider>
  );
}

describe('cart badge after logout', () => {
  it('clears the item count when the shopper signs out', async () => {
    auth.isAuthenticated = true;
    const { client, takePending } = createHarness();
    render(<Harness client={client} />);

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    await act(async () => {
      takePending('Cart').respond({ cart: cartWithCount(2) });
    });
    expect(screen.getByTestId('count')).toHaveTextContent('2');

    auth.isAuthenticated = false;
    await act(async () => {
      (window as unknown as { __tickCart: () => void }).__tickCart();
    });

    expect(screen.getByTestId('count')).toHaveTextContent('0');
  });
});
