/**
 * iss-0076: rapid +/- must settle on the latest quantity, a line reduced to 0
 * must disappear immediately, and a cart query that started earlier must not
 * paint removed items again.
 */
import { ApolloClient, ApolloLink, InMemoryCache } from '@apollo/client';
import { from } from '@apollo/client/link';
import { ApolloProvider } from '@apollo/client/react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, type ReactNode } from 'react';
import { Observable } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CartItemRow } from '@/components/organisms/CartItemRow/CartItemRow';
import { CartDocument } from '@/lib/graphql/generated/graphql';
import { resetCartCacheGuardForTests } from '@/lib/cart/cartCacheGuard';
import { createCartQueryGuardLink } from '@/lib/cart/cartQueryGuardLink';
import { typePolicies } from '@/lib/graphql/cachePolicies';
import { fragmentRegistry } from '@/lib/graphql/fragmentRegistry';
import { CartProvider, useCart } from '@/lib/providers/CartProvider';

vi.mock('@/lib/hooks/useAuth', () => ({
  useAuth: vi.fn(() => ({
    customer: null,
    isAuthenticated: false,
    isLoading: false,
    pendingDeletion: false,
    sendOtp: vi.fn(),
    verifyOtp: vi.fn(),
    changeCustomerPhone: vi.fn(),
    reactivateAccount: vi.fn(),
    logout: vi.fn(),
  })),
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
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), custom: vi.fn(), dismiss: vi.fn() },
}));

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

const VARIANT_ID = 'variant-a';
const ITEM_ID = `item-${VARIANT_ID}`;

type CartPayload = {
  __typename: 'CartType';
  id: string;
  sessionId: string | null;
  customerId: string | null;
  items: Array<{
    __typename: 'CartItemType';
    id: string;
    quantity: number;
    variantId: string;
    productVariant: {
      __typename: 'ProductVariantType';
      id: string;
      price: number;
      compareAtPrice: null;
      sku: string;
      stockQuantity: number;
      optionsJson: null;
      product: {
        __typename: 'ProductType';
        id: string;
        name: string;
        slug: string;
        storeId: string;
        thumbnailUrl: null;
        compareAtPrice: null;
        store: { __typename: 'StoreType'; id: string; name: string; slug: string };
      };
    };
  }>;
  warnings: [];
};

function makeCart(quantity: number): CartPayload {
  return {
    __typename: 'CartType',
    id: 'cart-1',
    sessionId: SESSION_ID,
    customerId: null,
    items:
      quantity <= 0
        ? []
        : [
            {
              __typename: 'CartItemType',
              id: ITEM_ID,
              quantity,
              variantId: VARIANT_ID,
              productVariant: {
                __typename: 'ProductVariantType',
                id: VARIANT_ID,
                price: 100,
                compareAtPrice: null,
                sku: 'SKU-1',
                stockQuantity: 10,
                optionsJson: null,
                product: {
                  __typename: 'ProductType',
                  id: 'product-1',
                  name: 'Dog food',
                  slug: 'dog-food',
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
            },
          ],
    warnings: [],
  };
}

type PendingOperation = {
  operationName: string;
  variables: Record<string, unknown>;
  respond: (data: Record<string, unknown>) => void;
};

function createHarness() {
  const pending: PendingOperation[] = [];
  const cache = new InMemoryCache({ typePolicies, fragments: fragmentRegistry });

  const link = from([
    createCartQueryGuardLink(cache),
    new ApolloLink(
      (operation) =>
        new Observable((observer) => {
          pending.push({
            operationName: operation.operationName ?? 'unknown',
            variables: operation.variables,
            respond: (data) => {
              observer.next({ data });
              observer.complete();
            },
          });
        }),
    ),
  ]);

  const client = new ApolloClient({
    link,
    cache,
  });

  const takePending = (operationName: string): PendingOperation => {
    const index = pending.findIndex((entry) => entry.operationName === operationName);
    if (index === -1) {
      throw new Error(
        `No pending "${operationName}" operation. Pending: ${pending
          .map((entry) => entry.operationName)
          .join(', ')}`,
      );
    }
    return pending.splice(index, 1)[0]!;
  };

  const hasPending = (operationName: string): boolean =>
    pending.some((entry) => entry.operationName === operationName);

  return { client, takePending, hasPending };
}

function quantityOf(operation: PendingOperation): number | undefined {
  const input = operation.variables.input as { quantity?: number } | undefined;
  return input?.quantity;
}

let capturedRefetch: (() => Promise<unknown>) | null = null;
let capturedUpdate: ((itemId: string, quantity: number) => Promise<void>) | null = null;

function CartLines() {
  const { items, loading, updateItem, removeItem, refetch } = useCart();
  useEffect(() => {
    capturedRefetch = refetch;
    capturedUpdate = updateItem;
  });

  const body =
    items.length === 0 ? (
      <div data-testid={loading ? 'cart-loading' : 'cart-empty'} />
    ) : (
      items.map((item) => (
        <CartItemRow
          key={item.id}
          item={item}
          selected
          onToggleSelect={() => undefined}
          onUpdateQuantity={updateItem}
          onChangeVariant={async () => undefined}
          onRemove={removeItem}
        />
      ))
    );

  return (
    <div data-testid="cart-state" data-count={String(items.length)} data-loading={String(loading)}>
      {body}
    </div>
  );
}

function renderCart(client: ApolloClient) {
  return render(
    <ApolloProvider client={client}>
      <CartProvider>
        <CartLines />
      </CartProvider>
    </ApolloProvider>,
  );
}

async function flush() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

async function loadCart(quantity: number, takePending: (name: string) => PendingOperation) {
  await flush();
  takePending('Cart').respond({ cart: makeCart(quantity) });
  await flush();
}

describe('cart quantity jump iss-0076', () => {
  beforeEach(() => {
    resetCartCacheGuardForTests();
    capturedRefetch = null;
    capturedUpdate = null;
  });

  it('keeps the latest quantity when an older update response arrives', async () => {
    const { client, takePending, hasPending } = createHarness();
    renderCart(client);
    await loadCart(1, takePending);

    const user = userEvent.setup();
    const increment = screen.getByRole('button', { name: 'เพิ่มจำนวน' });
    await user.click(increment);
    await waitFor(() => expect(hasPending('UpdateCartItem')).toBe(true));

    await user.click(increment);
    await user.click(increment);
    expect(screen.getByTestId(`cart-item-quantity-${ITEM_ID}`)).toHaveTextContent('4');

    const first = takePending('UpdateCartItem');
    const sent = quantityOf(first);
    await act(async () => {
      first.respond({ updateCartItem: makeCart(sent ?? 1) });
    });
    await flush();

    expect(screen.getByTestId(`cart-item-quantity-${ITEM_ID}`)).toHaveTextContent('4');

    if (sent !== 4) {
      await waitFor(() => expect(hasPending('UpdateCartItem')).toBe(true));
      const latest = takePending('UpdateCartItem');
      expect(quantityOf(latest)).toBe(4);
      await act(async () => {
        latest.respond({ updateCartItem: makeCart(4) });
      });
      await flush();
    }

    expect(screen.getByTestId(`cart-item-quantity-${ITEM_ID}`)).toHaveTextContent('4');
  });

  it('removes a line at quantity 0 and does not restore it from a stale update', async () => {
    const { client, takePending, hasPending } = createHarness();
    renderCart(client);
    await loadCart(2, takePending);

    const user = userEvent.setup();
    const decrement = screen.getByRole('button', { name: 'ลดจำนวน' });
    await user.click(decrement);
    await waitFor(() => expect(hasPending('UpdateCartItem')).toBe(true));
    expect(screen.getByTestId(`cart-item-quantity-${ITEM_ID}`)).toHaveTextContent('1');

    await user.click(screen.getByRole('button', { name: 'ลดจำนวน' }));
    expect(screen.getByTestId('cart-empty')).toBeInTheDocument();

    const staleUpdate = takePending('UpdateCartItem');
    await act(async () => {
      staleUpdate.respond({ updateCartItem: makeCart(quantityOf(staleUpdate) ?? 1) });
    });
    await flush();
    expect(screen.getByTestId('cart-empty')).toBeInTheDocument();

    await waitFor(() => expect(hasPending('RemoveCartItem')).toBe(true));
    await act(async () => {
      takePending('RemoveCartItem').respond({ removeCartItem: makeCart(0) });
    });
    await flush();
    expect(screen.getByTestId('cart-empty')).toBeInTheDocument();
  });

  it('does not flash removed items when an earlier cart query returns late', async () => {
    const { client, takePending, hasPending } = createHarness();
    renderCart(client);
    await loadCart(1, takePending);

    let refetchPromise: Promise<unknown> | undefined;
    await act(async () => {
      refetchPromise = capturedRefetch?.();
      await Promise.resolve();
    });
    expect(hasPending('Cart')).toBe(true);

    if (!capturedUpdate) {
      throw new Error('updateItem was not captured');
    }
    let removePromise: Promise<void> | undefined;
    await act(async () => {
      removePromise = capturedUpdate?.(ITEM_ID, 0);
      await Promise.resolve();
    });
    await act(async () => {
      takePending('Cart').respond({ cart: makeCart(1) });
      await refetchPromise;
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    await flush();
    // The in-flight Cart query still carries the previous lines. It must not
    // paint them again after the shopper has already removed the line.
    const cached = client.readQuery({
      query: CartDocument,
      variables: { sessionId: SESSION_ID },
    });
    expect(cached?.cart.items.length, 'cache').toBe(0);
    expect(screen.getByTestId('cart-state')).toHaveAttribute('data-count', '0');

    await waitFor(() => expect(hasPending('RemoveCartItem')).toBe(true));
    await act(async () => {
      takePending('RemoveCartItem').respond({ removeCartItem: makeCart(0) });
      await removePromise;
    });
    await flush();
    expect(screen.getByTestId('cart-state')).toHaveAttribute('data-count', '0');
    expect(screen.getByTestId('cart-empty')).toBeInTheDocument();
  });
});
