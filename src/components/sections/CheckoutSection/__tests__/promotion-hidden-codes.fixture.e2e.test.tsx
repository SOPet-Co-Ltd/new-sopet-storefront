/**
 * Hidden / private promo codes — storefront checkout (fixture-e2e).
 * HC-020, HC-024, HC-030 — list omits hidden; batch uses catalog only; manual code works.
 */
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { graphql, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CheckoutPlatformPromotionModal } from '@/components/sections/CheckoutPromotionSection/CheckoutPlatformPromotionModal';
import { CheckoutStorePromotionModal } from '@/components/sections/CheckoutSection/CheckoutStorePromotionModal';
import { createApolloTestWrapper } from '@/test/createApolloTestWrapper';
import { CHECKOUT_STORE_ID } from '@/test/mocks/fixtures/checkout';
import {
  AUTH_MOCK_USAGE,
  listTimeUsablePlatformPromotion,
  validatePromotionBxGyEligible,
} from '@/test/mocks/fixtures/promotion-universal-conditions';
import { server } from '@/test/mocks/server';

vi.mock('@/lib/hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

vi.mock('@/hooks/useIsMobile', () => ({
  useIsMobile: () => false,
}));

import { useAuth } from '@/lib/hooks/useAuth';

const mockedUseAuth = vi.mocked(useAuth);
const ApolloTestWrapper = createApolloTestWrapper();

const visibleStorePromo = {
  __typename: 'PromotionType' as const,
  id: 'promo-visible-store-1',
  code: 'STOREPUBLIC10',
  name: 'โปรร้านมองเห็นได้',
  description: null as string | null,
  type: 'percentage',
  discountValue: 10,
  minPurchaseAmount: null as number | null,
  maxDiscountAmount: null as number | null,
  expiresAt: '2027-05-24T00:00:00.000Z',
  scope: 'store',
  storeId: CHECKOUT_STORE_ID,
  conditions: null as string | null,
  autoApply: false,
  priority: 0,
};

function mockLoggedInAuth() {
  mockedUseAuth.mockReturnValue({
    customer: AUTH_MOCK_USAGE.loggedIn.useAuthReturn.customer as never,
    isAuthenticated: true,
    isLoading: false,
    pendingDeletion: false,
    sendOtp: vi.fn(),
    verifyOtp: vi.fn(),
    changeCustomerPhone: vi.fn(),
    reactivateAccount: vi.fn(),
    logout: vi.fn(),
  });
}

function platformCatalogHandlers() {
  return [
    graphql.query('ActivePlatformPromotions', () => {
      return HttpResponse.json({
        data: { activePlatformPromotions: [listTimeUsablePlatformPromotion] },
      });
    }),
    graphql.query('ValidatePromotions', () => {
      return HttpResponse.json({
        data: {
          validatePromotions: {
            __typename: 'ValidatePromotionsResult',
            items: [
              {
                __typename: 'PromotionEligibilityResult',
                id: listTimeUsablePlatformPromotion.id,
                code: listTimeUsablePlatformPromotion.code,
                name: listTimeUsablePlatformPromotion.name,
                eligible: true,
                ineligibilityReason: null,
                discountAmount: 50,
                freeUnits: null,
              },
            ],
          },
        },
      });
    }),
    graphql.query('ValidatePromotion', ({ variables }) => {
      const code = (variables as { input?: { code?: string } })?.input?.code?.toUpperCase();
      if (code === 'SECRET50') {
        return HttpResponse.json({
          data: {
            validatePromotion: {
              __typename: 'PromotionValidationResult',
              code: 'SECRET50',
              name: 'โปรลับ',
              type: 'percentage',
              discountAmount: 50,
              ineligibilityReason: null,
              freeUnits: null,
            },
          },
        });
      }
      return HttpResponse.json({
        data: {
          validatePromotion: {
            ...validatePromotionBxGyEligible,
            code: listTimeUsablePlatformPromotion.code,
            name: listTimeUsablePlatformPromotion.name,
          },
        },
      });
    }),
  ];
}

describe('Promotion hidden codes — platform modal (fixture-e2e)', () => {
  beforeEach(() => {
    mockLoggedInAuth();
  });

  it('HC-020/024: hidden promo absent from picker and validatePromotions batch', async () => {
    let batchPromotionCodes: string[] = [];
    let validatePromotionsCount = 0;
    server.use(
      graphql.query('ActivePlatformPromotions', () => {
        return HttpResponse.json({
          data: { activePlatformPromotions: [listTimeUsablePlatformPromotion] },
        });
      }),
      graphql.query('ValidatePromotions', ({ variables }) => {
        validatePromotionsCount += 1;
        const input = (variables as { input?: { promotions?: { code?: string }[] } })?.input;
        batchPromotionCodes =
          input?.promotions?.map((p) => p.code).filter((c): c is string => Boolean(c)) ?? [];
        return HttpResponse.json({
          data: {
            validatePromotions: {
              __typename: 'ValidatePromotionsResult',
              items: [
                {
                  __typename: 'PromotionEligibilityResult',
                  id: listTimeUsablePlatformPromotion.id,
                  code: listTimeUsablePlatformPromotion.code,
                  name: listTimeUsablePlatformPromotion.name,
                  eligible: true,
                  ineligibilityReason: null,
                  discountAmount: 50,
                  freeUnits: null,
                },
              ],
            },
          },
        });
      }),
      graphql.query('ValidatePromotion', () => {
        return HttpResponse.json({
          data: {
            validatePromotion: {
              ...validatePromotionBxGyEligible,
              code: listTimeUsablePlatformPromotion.code,
              name: listTimeUsablePlatformPromotion.name,
            },
          },
        });
      }),
    );

    render(
      <ApolloTestWrapper>
        <CheckoutPlatformPromotionModal
          isOpen
          subtotal={1000}
          appliedPromotions={[]}
          onClose={vi.fn()}
          onConfirm={vi.fn()}
        />
      </ApolloTestWrapper>,
    );

    const modal = await screen.findByTestId('checkout-platform-promotion-modal');
    await waitFor(() => {
      expect(within(modal).getByText('ใช้ได้ตอนนี้ (1)')).toBeInTheDocument();
      expect(within(modal).getByRole('button', { name: /ส่วนลด ฿50/ })).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(validatePromotionsCount).toBe(1);
      expect(batchPromotionCodes).toEqual([listTimeUsablePlatformPromotion.code]);
    });
    expect(within(modal).queryByText('โปรลับ')).not.toBeInTheDocument();
    expect(within(modal).queryByText('SECRET50')).not.toBeInTheDocument();
  }, 15_000);

  it('HC-030: manual code applies hidden promo not in catalog', async () => {
    const user = userEvent.setup();
    server.use(...platformCatalogHandlers());

    render(
      <ApolloTestWrapper>
        <CheckoutPlatformPromotionModal
          isOpen
          subtotal={1000}
          appliedPromotions={[]}
          onClose={vi.fn()}
          onConfirm={vi.fn()}
        />
      </ApolloTestWrapper>,
    );

    const modal = await screen.findByTestId('checkout-platform-promotion-modal');
    await waitFor(() => {
      expect(within(modal).getByText('ใช้ได้ตอนนี้ (1)')).toBeInTheDocument();
    });

    const input = within(modal).getByTestId('platform-promotion-code-input');
    await user.type(input, 'SECRET50');
    await user.click(within(modal).getByRole('button', { name: 'ใช้โค้ด' }));

    await waitFor(() => {
      expect(within(modal).getByRole('button', { name: /ส่วนลด 50%/ })).toBeInTheDocument();
    });
  }, 15_000);
});

describe('Promotion hidden codes — store modal (fixture-e2e)', () => {
  beforeEach(() => {
    mockLoggedInAuth();
  });

  it('HC-040: store modal manual code applies hidden promo not in catalog', async () => {
    const user = userEvent.setup();
    server.use(
      graphql.query('ActiveStorePromotions', () => {
        return HttpResponse.json({
          data: { activeStorePromotions: [visibleStorePromo] },
        });
      }),
      graphql.query('ValidatePromotions', () => {
        return HttpResponse.json({
          data: {
            validatePromotions: {
              __typename: 'ValidatePromotionsResult',
              items: [
                {
                  __typename: 'PromotionEligibilityResult',
                  id: visibleStorePromo.id,
                  code: visibleStorePromo.code,
                  name: visibleStorePromo.name,
                  eligible: true,
                  ineligibilityReason: null,
                  discountAmount: 50,
                  freeUnits: null,
                },
              ],
            },
          },
        });
      }),
      graphql.query('ValidatePromotion', ({ variables }) => {
        const code = (variables as { input?: { code?: string } })?.input?.code?.toUpperCase();
        if (code === 'STORESECRET') {
          return HttpResponse.json({
            data: {
              validatePromotion: {
                __typename: 'PromotionValidationResult',
                code: 'STORESECRET',
                name: 'โปรร้านลับ',
                type: 'percentage',
                discountAmount: 30,
                ineligibilityReason: null,
                freeUnits: null,
              },
            },
          });
        }
        return HttpResponse.json({
          data: {
            validatePromotion: {
              ...validatePromotionBxGyEligible,
              code: visibleStorePromo.code,
              name: visibleStorePromo.name,
            },
          },
        });
      }),
    );

    render(
      <ApolloTestWrapper>
        <CheckoutStorePromotionModal
          isOpen
          storeId={CHECKOUT_STORE_ID}
          storeName="ร้านทดสอบ"
          storeSubtotal={1000}
          appliedPromotions={[]}
          onClose={vi.fn()}
          onConfirm={vi.fn()}
        />
      </ApolloTestWrapper>,
    );

    const modal = await screen.findByTestId('checkout-store-promotion-modal');
    await waitFor(() => {
      expect(within(modal).getByText('ใช้ได้ตอนนี้ (1)')).toBeInTheDocument();
    });

    const input = within(modal).getByTestId('store-promotion-code-input');
    await user.type(input, 'STORESECRET');
    await user.click(within(modal).getByRole('button', { name: 'ใช้โค้ด' }));

    await waitFor(() => {
      expect(within(modal).getByRole('button', { name: /ส่วนลด 30%/ })).toBeInTheDocument();
    });
  }, 15_000);
});
