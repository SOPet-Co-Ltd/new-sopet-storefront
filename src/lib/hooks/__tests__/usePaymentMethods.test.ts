import { renderHook, waitFor } from '@testing-library/react';
import { graphql, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApolloTestWrapper } from '@/test/createApolloTestWrapper';
import { usePaymentMethods } from '@/lib/hooks/usePaymentMethods';
import { samplePaymentMethod } from '@/test/mocks/fixtures/account';
import { server } from '@/test/mocks/server';

const { mockUseAuth } = vi.hoisted(() => ({
  mockUseAuth: vi.fn(),
}));

vi.mock('@/lib/hooks/useAuth', () => ({
  useAuth: () => mockUseAuth(),
}));

const createWrapper = createApolloTestWrapper;

function savedCard(
  overrides: Partial<typeof samplePaymentMethod> & { id: string; isDefault: boolean },
) {
  return {
    __typename: 'SavedPaymentMethodType' as const,
    ...samplePaymentMethod,
    ...overrides,
  };
}

afterEach(() => {
  mockUseAuth.mockReset();
});

describe('usePaymentMethods deletePaymentMethod', () => {
  it('removes the card from cache immediately', async () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true });

    const cards = [
      savedCard({ id: 'pm-old', lastFour: '1111', isDefault: true }),
      savedCard({ id: 'pm-go', lastFour: '2222', isDefault: false }),
    ];

    server.use(
      graphql.query('PaymentMethods', () => HttpResponse.json({ data: { paymentMethods: cards } })),
      graphql.mutation('DeletePaymentMethod', () =>
        HttpResponse.json({ data: { deletePaymentMethod: true } }),
      ),
    );

    const { result } = renderHook(() => usePaymentMethods(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.paymentMethods).toHaveLength(2);
    });

    await result.current.deletePaymentMethod('pm-go');

    await waitFor(() => {
      expect(result.current.paymentMethods.map((method) => method.id)).toEqual(['pm-old']);
    });
  });
});

describe('usePaymentMethods addPaymentMethod', () => {
  it('clears the previous default in cache when add returns isDefault true', async () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true });

    const cards = [
      savedCard({ id: 'pm-old', lastFour: '1111', isDefault: true }),
      savedCard({ id: 'pm-new', lastFour: '2222', isDefault: false }),
    ];

    server.use(
      graphql.query('PaymentMethods', () => HttpResponse.json({ data: { paymentMethods: cards } })),
      graphql.mutation('AddPaymentMethod', () =>
        HttpResponse.json({
          data: {
            addPaymentMethod: savedCard({
              id: 'pm-new',
              lastFour: '2222',
              isDefault: true,
            }),
          },
        }),
      ),
    );

    const { result } = renderHook(() => usePaymentMethods(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.paymentMethods).toHaveLength(2);
    });

    await result.current.addPaymentMethod({ cardCipher: 'cipher', isDefault: true });

    await waitFor(() => {
      const defaults = result.current.paymentMethods.filter((method) => method.isDefault);
      expect(defaults.map((method) => method.id)).toEqual(['pm-new']);
    });
  });
});

describe('usePaymentMethods setDefaultPaymentMethod', () => {
  it('never leaves two บัตรหลัก flags after setting a new default (ACC-SAVECARD-19)', async () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true });

    const cards = [
      savedCard({ id: 'pm-old', lastFour: '1111', isDefault: true }),
      savedCard({ id: 'pm-new', lastFour: '2222', isDefault: false }),
      savedCard({ id: 'pm-3', lastFour: '3333', isDefault: false }),
      savedCard({ id: 'pm-4', lastFour: '4444', isDefault: false }),
    ];
    let paymentMethodsQueryCount = 0;

    server.use(
      graphql.query('PaymentMethods', async () => {
        paymentMethodsQueryCount += 1;
        if (paymentMethodsQueryCount > 1) {
          // Reproduce the 1–3s refetch gap from the bug report.
          await new Promise((resolve) => {
            setTimeout(resolve, 1_500);
          });
        }
        return HttpResponse.json({ data: { paymentMethods: cards } });
      }),
      graphql.mutation('SetDefaultPaymentMethod', async () => {
        await new Promise((resolve) => {
          setTimeout(resolve, 80);
        });
        return HttpResponse.json({
          data: {
            setDefaultPaymentMethod: { ...cards[1], isDefault: true },
          },
        });
      }),
    );

    const { result } = renderHook(() => usePaymentMethods(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.paymentMethods).toHaveLength(4);
    });

    const pending = result.current.setDefaultPaymentMethod('pm-new');

    await waitFor(() => {
      const defaults = result.current.paymentMethods.filter((method) => method.isDefault);
      expect(defaults.map((method) => method.id)).toEqual(['pm-new']);
    });

    await pending;

    const defaultsAfterMutation = result.current.paymentMethods.filter(
      (method) => method.isDefault,
    );
    expect(defaultsAfterMutation.map((method) => method.id)).toEqual(['pm-new']);
  });
});
