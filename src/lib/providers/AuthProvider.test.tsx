import { act, type ComponentProps } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MockedProvider } from '@apollo/client/testing/react';
import { MeDocument, VerifyCustomerOtpDocument } from '@/lib/graphql/generated/graphql';
import { AUTH_COMPANION_COOKIE } from '@/lib/config';
import {
  GUEST_CHECKOUT_REMEMBER_KEY,
  saveGuestCheckoutRemember,
} from '@/lib/checkout/guestCheckoutRemember';
import { notifyAuthFailure } from '@/lib/graphql/authLink';
import { resetSessionIdForTests, seedSessionIdForTests } from '@/lib/session';
import { AuthProvider, type AuthContextValue } from './AuthProvider';
import { useAuth } from '@/lib/hooks/useAuth';

const TEST_SESSION_ID = 'a1b2c3d4-e5f6-4789-a012-3456789abcde';
const TEST_CUSTOMER = {
  id: 'cust-1',
  phone: '0812345678',
  email: 'test@example.com',
  fullName: 'สมชาย ใจดี',
};

function AuthProbe({ onContext }: { onContext: (context: AuthContextValue) => void }) {
  const context = useAuth();
  onContext(context);
  return (
    <div
      data-authenticated={String(context.isAuthenticated)}
      data-loading={String(context.isLoading)}
      data-customer-id={context.customer?.id ?? ''}
      data-pending-deletion={String(context.pendingDeletion)}
    />
  );
}

async function waitFor(predicate: () => boolean, timeoutMs = 2_000): Promise<void> {
  const startedAt = Date.now();

  while (!predicate()) {
    if (Date.now() - startedAt > timeoutMs) {
      throw new Error('Timed out waiting for condition');
    }
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

function renderAuthProbe(
  onContext: (context: AuthContextValue) => void,
  mocks: ComponentProps<typeof MockedProvider>['mocks'] = [],
): { container: HTMLDivElement; root: Root } {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);

  act(() => {
    root.render(
      <MockedProvider mocks={mocks}>
        <AuthProvider>
          <AuthProbe onContext={onContext} />
        </AuthProvider>
      </MockedProvider>,
    );
  });

  return { container, root };
}

describe('AuthProvider', () => {
  let roots: Root[] = [];

  beforeEach(() => {
    resetSessionIdForTests();
    seedSessionIdForTests(TEST_SESSION_ID);
    sessionStorage.clear();
    document.cookie = `${AUTH_COMPANION_COOKIE}=; max-age=0; path=/`;
    global.fetch = async () => new Response(JSON.stringify({ ok: true }), { status: 200 });
  });

  afterEach(() => {
    for (const root of roots) {
      act(() => {
        root.unmount();
      });
    }
    roots = [];
    document.body.innerHTML = '';
    sessionStorage.clear();
    resetSessionIdForTests();
    document.cookie = `${AUTH_COMPANION_COOKIE}=; max-age=0; path=/`;
  });

  it('skips me query when anonymous', async () => {
    let meRequested = false;

    let context: AuthContextValue | null = null;
    const { root } = renderAuthProbe(
      (value) => {
        context = value;
      },
      [
        {
          request: { query: MeDocument },
          result: () => {
            meRequested = true;
            return {
              data: {
                me: {
                  customer: TEST_CUSTOMER,
                },
              },
            };
          },
        },
      ],
    );
    roots.push(root);

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(meRequested).toBe(false);
    expect(context).not.toBeNull();
    expect(context!.isAuthenticated).toBe(false);
    expect(context!.isLoading).toBe(false);
    expect(context!.customer).toBeNull();
  });

  it('sets isAuthenticated and persists tokens after verifyOtp success', async () => {
    let context: AuthContextValue | null = null;
    const { container, root } = renderAuthProbe(
      (value) => {
        context = value;
      },
      [
        {
          request: {
            query: VerifyCustomerOtpDocument,
            variables: {
              input: {
                phone: '0812345678',
                code: '123456',
                sessionId: TEST_SESSION_ID,
              },
            },
          },
          result: {
            data: {
              verifyCustomerOtp: {
                customer: TEST_CUSTOMER,
                pendingDeletion: false,
                reactivationToken: null,
                tokens: {
                  accessToken: 'access-jwt',
                  refreshToken: 'refresh-jwt',
                },
              },
            },
          },
        },
        {
          request: { query: MeDocument },
          result: {
            data: {
              me: {
                customer: TEST_CUSTOMER,
              },
            },
          },
        },
      ],
    );
    roots.push(root);

    await act(async () => {
      await context!.verifyOtp('0812345678', '123456');
    });

    await act(async () => {
      await waitFor(() => context!.isAuthenticated);
    });

    expect(context!.isAuthenticated).toBe(true);
    expect(
      container.querySelector('[data-authenticated]')?.getAttribute('data-authenticated'),
    ).toBe('true');

    await act(async () => {
      await waitFor(() => context!.customer?.id === TEST_CUSTOMER.id);
    });

    expect(context!.customer).toEqual(TEST_CUSTOMER);
  });

  it('clears auth tokens on logout while preserving guest session memory', async () => {
    document.cookie = `${AUTH_COMPANION_COOKIE}=1; path=/`;

    let context: AuthContextValue | null = null;
    const { container, root } = renderAuthProbe(
      (value) => {
        context = value;
      },
      [
        {
          request: { query: MeDocument },
          result: {
            data: {
              me: {
                customer: TEST_CUSTOMER,
              },
            },
          },
        },
      ],
    );
    roots.push(root);

    await act(async () => {
      await waitFor(() => context!.isAuthenticated);
    });

    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
    });
    saveGuestCheckoutRemember({
      contactPhone: '0974151331',
      recipientFullName: 'asd',
      recipientPhone: '0974151331',
      address: 'asd',
      district: '',
      province: '',
      postalCode: '',
      email: 'xxx@gmail.com',
    });
    expect(store.get(GUEST_CHECKOUT_REMEMBER_KEY)).toBeTruthy();

    await act(async () => {
      await context!.logout();
    });

    expect(store.has(GUEST_CHECKOUT_REMEMBER_KEY)).toBe(false);
    vi.unstubAllGlobals();
    expect(document.cookie.includes(`${AUTH_COMPANION_COOKIE}=1`)).toBe(false);
    expect(context!.isAuthenticated).toBe(false);
    expect(context!.customer).toBeNull();
    expect(
      container.querySelector('[data-authenticated]')?.getAttribute('data-authenticated'),
    ).toBe('false');
    // Guest session is HttpOnly via BFF; client memory mirror remains until rotate.
    const { getSessionId } = await import('@/lib/session');
    expect(getSessionId()).toBe(TEST_SESSION_ID);
  });

  it('preserves guest checkout remember when notifyAuthFailure runs for anonymous shoppers', async () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
    });

    let context: AuthContextValue | null = null;
    const { root } = renderAuthProbe((value) => {
      context = value;
    });
    roots.push(root);

    await act(async () => {
      await waitFor(() => !context!.isLoading);
    });
    expect(context!.isAuthenticated).toBe(false);

    saveGuestCheckoutRemember({
      contactPhone: '0812345678',
      recipientFullName: 'Guest',
      recipientPhone: '0812345678',
      address: '123 Test',
      district: 'ปทุมวัน',
      province: 'กรุงเทพมหานคร',
      postalCode: '10330',
      email: 'guest@test.com',
    });
    expect(store.has(GUEST_CHECKOUT_REMEMBER_KEY)).toBe(true);

    act(() => {
      notifyAuthFailure();
    });

    expect(store.has(GUEST_CHECKOUT_REMEMBER_KEY)).toBe(true);
    vi.unstubAllGlobals();
  });

  it('clears guest checkout remember when notifyAuthFailure runs with an active session', async () => {
    document.cookie = `${AUTH_COMPANION_COOKIE}=1; path=/`;

    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
    });

    let context: AuthContextValue | null = null;
    const { root } = renderAuthProbe(
      (value) => {
        context = value;
      },
      [
        {
          request: { query: MeDocument },
          result: {
            data: {
              me: {
                customer: TEST_CUSTOMER,
              },
            },
          },
        },
      ],
    );
    roots.push(root);

    await act(async () => {
      await waitFor(() => context!.isAuthenticated);
    });

    saveGuestCheckoutRemember({
      contactPhone: '0812345678',
      recipientFullName: 'Guest',
      recipientPhone: '0812345678',
      address: '123 Test',
      district: '',
      province: '',
      postalCode: '',
      email: 'guest@test.com',
    });
    expect(store.has(GUEST_CHECKOUT_REMEMBER_KEY)).toBe(true);

    act(() => {
      notifyAuthFailure();
    });

    expect(store.has(GUEST_CHECKOUT_REMEMBER_KEY)).toBe(false);
    vi.unstubAllGlobals();
  });

  it('throws when useAuth is used outside AuthProvider', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    roots.push(root);

    expect(() => {
      act(() => {
        root.render(<AuthProbe onContext={() => {}} />);
      });
    }).toThrow('useAuth must be used within AuthProvider');
  });
});
