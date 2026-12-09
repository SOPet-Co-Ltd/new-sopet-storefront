/**
 * MS-020+ — platform lane stacks via sequential apply (not modal multi-select).
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { graphql, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CheckoutPromotionSection } from '@/components/sections/CheckoutPromotionSection/CheckoutPromotionSection';
import { CheckoutProvider } from '@/lib/providers/CheckoutProvider';
import { createApolloTestWrapper } from '@/test/createApolloTestWrapper';
import { sampleCartItem } from '@/test/mocks/fixtures/cart';
import { samplePromotionValidation } from '@/test/mocks/fixtures/checkout';
import { server } from '@/test/mocks/server';

const applyCheckoutPromotionCode = vi.fn();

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

vi.mock('@/components/sections/CheckoutSection/useCheckoutSubmit', async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import('@/components/sections/CheckoutSection/useCheckoutSubmit')
    >();
  return {
    ...actual,
    applyCheckoutPromotionCode: (...args: Parameters<typeof applyCheckoutPromotionCode>) =>
      applyCheckoutPromotionCode(...args),
  };
});

describe('CheckoutPromotionSection — promotion stack (MS-020)', () => {
  const ApolloTestWrapper = createApolloTestWrapper();

  beforeEach(() => {
    applyCheckoutPromotionCode.mockReset();
    applyCheckoutPromotionCode.mockImplementation(async (params) => {
      const code = params.code.trim().toUpperCase();
      params.addPlatformPromotion({
        code,
        name: code === 'SAVE10' ? 'ลด 10 บาท' : 'ลด 50 บาท',
        discountAmount: code === 'SAVE10' ? 10 : 50,
        type: 'fixed_amount',
        discountValue: code === 'SAVE10' ? 10 : 50,
        maxDiscountAmount: null,
        freeUnits: null,
        productId: null,
      });
    });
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
      graphql.query('ValidatePromotion', () =>
        HttpResponse.json({ data: { validatePromotion: samplePromotionValidation } }),
      ),
    );
  });

  it('shows one applied card per platform code after sequential apply', async () => {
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
      expect(screen.getAllByTestId('applied-platform-promotion')).toHaveLength(2);
    });

    expect(applyCheckoutPromotionCode).toHaveBeenCalledTimes(2);
    expect(screen.getByText('ลด 10 บาท')).toBeInTheDocument();
    expect(screen.getByText('ลด 50 บาท')).toBeInTheDocument();
  });
});
