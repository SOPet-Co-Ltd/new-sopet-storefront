/**
 * Platform lane — at most one product promo via sequential code apply.
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { graphql, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CheckoutPromotionSection } from '@/components/sections/CheckoutPromotionSection/CheckoutPromotionSection';
import { CheckoutProvider } from '@/lib/providers/CheckoutProvider';
import { PROMOTION_KIND_LIMIT_MESSAGES } from '@/lib/checkout/promotionModalSelection';
import { createApolloTestWrapper } from '@/test/createApolloTestWrapper';
import { sampleCartItem } from '@/test/mocks/fixtures/cart';
import { server } from '@/test/mocks/server';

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

vi.mock('@/lib/hooks/useCheckoutCartSelection', () => ({
  useCheckoutCartSelection: () => ({
    selectedSubtotal: 1000,
    selectedItems: [sampleCartItem],
    selectedItemsByStore: [],
    selectedItemCount: 1,
  }),
}));

describe('CheckoutPromotionSection — promotion stack (MS-020)', () => {
  const ApolloTestWrapper = createApolloTestWrapper();

  beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
    server.use(
      graphql.query('ValidatePromotion', ({ variables }) => {
        const code = String((variables as { input?: { code?: string } })?.input?.code ?? '')
          .trim()
          .toUpperCase();
        const discount = code === 'SAVE10' ? 10 : 50;
        return HttpResponse.json({
          data: {
            validatePromotion: {
              __typename: 'PromotionValidationResult',
              code,
              name: code === 'SAVE10' ? 'ลด 10 บาท' : 'ลด 50 บาท',
              type: 'fixed_amount',
              discountAmount: discount,
              ineligibilityReason: null,
              freeUnits: null,
            },
          },
        });
      }),
    );
  });

  it('blocks a second product platform code after the first is applied', async () => {
    const user = userEvent.setup();

    render(
      <ApolloTestWrapper>
        <CheckoutProvider>
          <CheckoutPromotionSection />
        </CheckoutProvider>
      </ApolloTestWrapper>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('promotion-code-input')).toBeInTheDocument();
    });

    const input = screen.getByTestId('promotion-code-input');
    await user.type(input, 'SAVE10');
    await user.click(screen.getByTestId('promotion-apply-button'));

    await waitFor(() => {
      expect(screen.getAllByTestId('applied-platform-promotion')).toHaveLength(1);
    });

    await user.clear(input);
    await user.type(input, 'FIX50');
    await user.click(screen.getByTestId('promotion-apply-button'));

    await waitFor(() => {
      expect(screen.getByText(PROMOTION_KIND_LIMIT_MESSAGES.product)).toBeInTheDocument();
    });

    expect(screen.getAllByTestId('applied-platform-promotion')).toHaveLength(1);
    expect(screen.getByText('ลด 10 บาท')).toBeInTheDocument();
    expect(screen.queryByText('ลด 50 บาท')).not.toBeInTheDocument();
  });
});
