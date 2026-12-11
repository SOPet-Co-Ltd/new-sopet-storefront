import type { ComponentProps } from 'react';
import { render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CheckoutAutoApplyController } from '@/components/sections/CheckoutSection/CheckoutAutoApplyController';
import {
  buildAutoApplyCartFingerprint,
  hasAutoApplyAttempted,
  markAutoApplyAttempted,
  resetAutoApplyOnceGateMemory,
} from '@/lib/checkout/autoApplyOnceGate';

const { runCheckoutAutoApply, apolloQuery } = vi.hoisted(() => ({
  runCheckoutAutoApply: vi.fn(async () => ({
    settled: true as const,
    appliedPlatformCode: null,
    appliedStoreCodes: {},
  })),
  apolloQuery: vi.fn(),
}));

vi.mock('@/lib/checkout/runCheckoutAutoApply', () => ({
  runCheckoutAutoApply,
}));

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/checkout',
}));

vi.mock('@apollo/client/react', () => ({
  useApolloClient: () => ({ query: apolloQuery }),
  useQuery: () => ({
    data: {
      activePlatformPromotions: [{ id: 'p1', code: 'PLAT', autoApply: true, priority: 1 }],
    },
    loading: false,
    error: undefined,
  }),
}));

const cartItemA = {
  id: 'ci-1',
  variantId: 'var-a',
  quantity: 1,
  productVariant: {
    id: 'var-a',
    price: 100,
    product: { id: 'p1', storeId: 'store-a', store: { id: 'store-a', name: 'A' } },
  },
};

const mockCart = {
  loading: false,
  selectedItemCount: 1,
  selectedItems: [cartItemA] as unknown[],
  selectedItemsByStore: [
    {
      storeId: 'store-a',
      storeName: 'A',
      storeSlug: null,
      items: [cartItemA],
      subtotal: 100,
    },
  ],
  selectedSubtotal: 100,
};

vi.mock('@/lib/providers/CartProvider', () => ({
  useCart: () => mockCart,
}));

const mockCheckout = {
  platformPromotions: [] as Array<{ code: string }>,
  storePromotionsByStoreId: {} as Record<string, unknown>,
  shippingByStoreId: {} as Record<string, { shippingOptionId: string; shippingFee: number }>,
  setPlatformPromotions: vi.fn(),
  setStorePromotionsForStore: vi.fn(),
  removePlatformPromotion: vi.fn(),
  removeStorePromotion: vi.fn(),
  setStackedPromotionDiscountTotal: vi.fn(),
};

vi.mock('@/lib/providers/CheckoutProvider', () => ({
  useCheckout: () => mockCheckout,
  getCheckoutPromotionCodes: () => ({
    platformPromotionCodes: mockCheckout.platformPromotions.map((p) => p.code),
    storePromotionCodes: [],
  }),
}));

vi.mock('@/lib/hooks/useAuth', () => ({
  useAuth: () => ({
    isAuthenticated: false,
    isLoading: false,
  }),
}));

const AUTO_APPLY_KEY = 'sopet.checkout.autoApplyAttempted';
const CART_FP = buildAutoApplyCartFingerprint([{ variantId: 'var-a', quantity: 1 }]);

function renderController(props: Partial<ComponentProps<typeof CheckoutAutoApplyController>> = {}) {
  return render(<CheckoutAutoApplyController guestIdentityReady guestContactPhone="" {...props} />);
}

describe('CheckoutAutoApplyController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    resetAutoApplyOnceGateMemory();
    mockCart.loading = false;
    mockCart.selectedItemCount = 1;
    mockCart.selectedItems = [cartItemA];
    mockCart.selectedItemsByStore = [
      {
        storeId: 'store-a',
        storeName: 'A',
        storeSlug: null,
        items: [cartItemA],
        subtotal: 100,
      },
    ];
    mockCart.selectedSubtotal = 100;
    mockCheckout.platformPromotions = [];
    mockCheckout.storePromotionsByStoreId = {};
  });

  afterEach(() => {
    sessionStorage.clear();
    resetAutoApplyOnceGateMemory();
  });

  it('renders no UI chrome (no spinner/toast)', () => {
    const { container } = renderController();
    expect(container).toBeEmptyDOMElement();
    expect(container.querySelector('[data-testid*="auto-apply"]')).toBeNull();
  });

  it('skips run when once-gate is already set for this cart fingerprint', async () => {
    markAutoApplyAttempted(CART_FP);
    expect(hasAutoApplyAttempted(CART_FP)).toBe(true);

    renderController();

    await waitFor(() => {
      expect(runCheckoutAutoApply).not.toHaveBeenCalled();
    });
  });

  it('runs once when ready and marks gate with cart fingerprint after settle', async () => {
    renderController();

    await waitFor(() => {
      expect(runCheckoutAutoApply).toHaveBeenCalledTimes(1);
    });

    await waitFor(() => {
      expect(sessionStorage.getItem(AUTO_APPLY_KEY)).toBe(CART_FP);
      expect(hasAutoApplyAttempted(CART_FP)).toBe(true);
    });
  });

  it('does not re-run after remount when gate matches same cart fingerprint', async () => {
    const first = renderController();
    await waitFor(() => {
      expect(runCheckoutAutoApply).toHaveBeenCalledTimes(1);
      expect(hasAutoApplyAttempted(CART_FP)).toBe(true);
    });

    first.unmount();
    runCheckoutAutoApply.mockClear();

    renderController();

    await waitFor(() => {
      expect(runCheckoutAutoApply).not.toHaveBeenCalled();
    });
  });

  it('re-runs and clears lanes when cart content fingerprint changes', async () => {
    const first = renderController();
    await waitFor(() => {
      expect(runCheckoutAutoApply).toHaveBeenCalledTimes(1);
      expect(hasAutoApplyAttempted(CART_FP)).toBe(true);
    });
    first.unmount();
    runCheckoutAutoApply.mockClear();

    const cartItemB = { ...cartItemA, id: 'ci-1', quantity: 3 };
    mockCart.selectedItems = [cartItemB];
    mockCart.selectedItemsByStore = [
      {
        storeId: 'store-a',
        storeName: 'A',
        storeSlug: null,
        items: [cartItemB],
        subtotal: 300,
      },
    ];
    mockCart.selectedSubtotal = 300;
    mockCheckout.platformPromotions = [{ code: 'OLD_PLAT' }];
    mockCheckout.storePromotionsByStoreId = {
      'store-a': [{ code: 'OLD_STORE', name: 'Old', discountAmount: 10 }],
    };

    const nextFp = buildAutoApplyCartFingerprint([{ variantId: 'var-a', quantity: 3 }]);
    expect(nextFp).not.toBe(CART_FP);

    renderController();

    await waitFor(() => {
      expect(runCheckoutAutoApply).toHaveBeenCalledTimes(1);
    });

    expect(mockCheckout.setPlatformPromotions).toHaveBeenCalledWith([]);
    expect(mockCheckout.setStorePromotionsForStore).toHaveBeenCalledWith('store-a', []);
    expect(runCheckoutAutoApply).toHaveBeenCalledWith(
      expect.objectContaining({
        platformPromotionCodes: [],
        storePromotionsByStoreId: {},
      }),
    );

    await waitFor(() => {
      expect(hasAutoApplyAttempted(nextFp)).toBe(true);
      expect(hasAutoApplyAttempted(CART_FP)).toBe(false);
    });
  });

  it('waits for guest identity hydration before auto-apply', async () => {
    renderController({ guestIdentityReady: false });

    await waitFor(() => {
      expect(runCheckoutAutoApply).not.toHaveBeenCalled();
    });
  });

  it('does not re-run when a sibling store promotion is written after settle', async () => {
    const { rerender } = renderController();
    await waitFor(() => {
      expect(runCheckoutAutoApply).toHaveBeenCalledTimes(1);
    });
    runCheckoutAutoApply.mockClear();

    mockCheckout.storePromotionsByStoreId = {
      'store-a': [{ code: 'AUTO_A', name: 'Auto A', discountAmount: 30 }],
      'store-b': [{ code: 'MANUAL_B', name: 'Manual B', discountAmount: 15 }],
    };
    rerender(<CheckoutAutoApplyController guestIdentityReady guestContactPhone="" />);

    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });
    expect(runCheckoutAutoApply).not.toHaveBeenCalled();
  });

  it('removes a coupon the guest phone already used, including one applied after the phone is known', async () => {
    apolloQuery.mockResolvedValue({
      data: {
        validatePromotion: {
          code: 'ONCE',
          name: 'ใช้ได้ครั้งเดียว',
          discountAmount: 0,
          ineligibilityReason: 'PROMOTION_CUSTOMER_LIMIT',
          freeUnits: 0,
        },
      },
    });

    const view = renderController({ guestContactPhone: '0932937667' });

    await waitFor(() => {
      expect(runCheckoutAutoApply).toHaveBeenCalled();
    });

    mockCheckout.platformPromotions = [{ code: 'ONCE' }];
    view.rerender(
      <CheckoutAutoApplyController guestIdentityReady guestContactPhone="0932937667" />,
    );

    await waitFor(() => {
      expect(mockCheckout.removePlatformPromotion).toHaveBeenCalledWith('ONCE');
    });
  });
});
