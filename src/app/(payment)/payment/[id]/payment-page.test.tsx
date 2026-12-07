import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { graphql, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PaymentPage from '@/app/(payment)/payment/[id]/page';
import {
  resetPayment3dsAutoRedirectMemory,
  threeDSAutoRedirectStorageKey,
} from '@/components/organisms/OrderPaymentForm/Payment3dsAutoRedirect';
import { createApolloTestWrapper } from '@/test/createApolloTestWrapper';
import {
  CHECKOUT_ORDER_ID,
  CHECKOUT_PAYMENT_ID,
  CHECKOUT_RETRY_PAYMENT_ID,
  samplePaidPayment,
  samplePendingPayment,
  sampleRetryPendingPayment,
} from '@/test/mocks/fixtures/checkout';
import { server } from '@/test/mocks/server';
import { tokenizeCard } from '@/lib/payment/beam';
import {
  clearCompletedPaymentOrder,
  markPaymentOrderCompleted,
} from '@/lib/payment/paymentRouteClosed';

const mockReplace = vi.fn();
const mockPush = vi.fn();
const mockCreatePayment = vi.fn();
const AUTHORIZE_URI = 'https://pay.omise.co/offsites/ofsp_test/pay';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
  }),
  useParams: () => ({ id: CHECKOUT_PAYMENT_ID }),
  usePathname: () => `/payment/${CHECKOUT_PAYMENT_ID}`,
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/lib/hooks/useAuth', () => ({
  useAuth: vi.fn(() => ({
    customer: null,
    isAuthenticated: false,
    isLoading: false,
    pendingDeletion: false,
    sendOtp: vi.fn(),
    verifyOtp: vi.fn(),
    reactivateAccount: vi.fn(),
    logout: vi.fn(),
  })),
}));

vi.mock('@/lib/hooks/usePaymentMethods', () => ({
  usePaymentMethods: vi.fn(() => ({
    paymentMethods: [],
    loading: false,
    error: undefined,
    refetch: vi.fn(),
    addPaymentMethod: vi.fn(),
    deletePaymentMethod: vi.fn(),
    setDefaultPaymentMethod: vi.fn(),
  })),
}));

vi.mock('@/lib/hooks/useOrders', () => ({
  useOrderDetail: vi.fn(() => ({
    order: null,
    loading: false,
    error: undefined,
    confirmOrderDelivered: vi.fn(),
    confirmingDelivery: false,
  })),
}));

vi.mock('@/lib/payment/cardTransport', () => ({
  encryptCardSecurityCodeTransport: vi.fn(async (cvv: string) => `rsa:v1:cvv-${cvv}`),
  encryptCardTransportPayload: vi.fn(async () => 'rsa:v1:card-cipher'),
}));

vi.mock('@/lib/payment/saveCard', () => ({
  buildSaveCardPayload: vi.fn(async () => ({
    cardCipher: 'rsa:v1:card-cipher',
    isDefault: true,
  })),
}));

vi.mock('@/lib/payment/beam', async () => {
  const actual = await vi.importActual<typeof import('@/lib/payment/beam')>('@/lib/payment/beam');
  return {
    ...actual,
    tokenizeCard: vi.fn(),
  };
});

/** Controllable checkout loading flags — drives PaymentPage `retrySubmitting={creatingPayment}`. */
const checkoutState = {
  creatingPayment: false,
};

vi.mock('@/lib/hooks/useCheckout', () => ({
  useCheckout: () => ({
    validatePromotion: vi.fn(),
    createOrder: vi.fn(),
    createPayment: mockCreatePayment,
    validatingPromotion: false,
    creatingOrder: false,
    creatingPayment: checkoutState.creatingPayment,
    loading: false,
    error: undefined,
  }),
}));

const samplePendingCardPayment = {
  ...samplePendingPayment,
  qrCodeUrl: null,
  authorizeUri: AUTHORIZE_URI,
  paymentMethod: 'credit_card',
  expiresAt: null,
};

const sampleFailedCardPayment = {
  ...samplePendingCardPayment,
  status: 'failed' as const,
  authorizeUri: null,
};

const samplePendingBankTransferPayment = {
  ...samplePendingPayment,
  paymentMethod: 'bank_transfer',
  qrCodeUrl: null,
  authorizeUri: null,
  expiresAt: null,
};

const paymentState = {
  payment: samplePendingPayment as
    | typeof samplePendingPayment
    | typeof samplePaidPayment
    | typeof samplePendingCardPayment
    | typeof sampleFailedCardPayment
    | typeof sampleRetryPendingPayment
    | typeof samplePendingBankTransferPayment,
};

const mockRefetchPayment = vi.fn();

vi.mock('@/lib/hooks/usePayment', async () => {
  const actual =
    await vi.importActual<typeof import('@/lib/hooks/usePayment')>('@/lib/hooks/usePayment');
  return {
    ...actual,
    usePayment: () => ({
      payment: paymentState.payment,
      loading: false,
      error: undefined,
      refetch: mockRefetchPayment,
      poll: vi.fn(),
      confirmingLateSuccess: false,
    }),
  };
});

const createWrapper = createApolloTestWrapper;

async function submitPromptPayRetry(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('radio', { name: /QR Code \/ PromptPay/i }));
  await user.click(screen.getByRole('button', { name: 'ยืนยันการชำระเงิน' }));
}

/** Mid-QR hides PromptPay — switch via card + Omise token. */
async function submitMidQrCardRetry(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('radio', { name: /Credit \/ Debit Card/i }));
  await user.type(screen.getByTestId('card-number-input'), '4111111111111111');
  await user.type(screen.getByTestId('card-name-input'), 'TEST USER');
  await user.type(screen.getByTestId('card-expiry-input'), '12/30');
  await user.type(screen.getByTestId('card-cvv-input'), '123');
  await user.click(screen.getByRole('button', { name: 'ยืนยันการชำระเงิน' }));
}

async function expandMidQrChangeMethod(user: ReturnType<typeof userEvent.setup>) {
  await waitFor(() => {
    expect(screen.getByRole('img', { name: 'PromptPay QR Code' })).toBeInTheDocument();
  });
  await user.click(screen.getByRole('button', { name: 'เปลี่ยนช่องทางการชำระเงิน' }));
  expect(screen.getByRole('heading', { name: 'เลือกวิธีชำระเงินใหม่' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'ยืนยันการชำระเงิน' })).toBeInTheDocument();
}

describe('PaymentPage', () => {
  beforeEach(() => {
    mockReplace.mockReset();
    mockPush.mockReset();
    mockRefetchPayment.mockReset();
    mockCreatePayment.mockReset();
    mockCreatePayment.mockResolvedValue(sampleRetryPendingPayment);
    checkoutState.creatingPayment = false;
    paymentState.payment = samplePendingPayment;
    sessionStorage.clear();
    clearCompletedPaymentOrder();
    resetPayment3dsAutoRedirectMemory();
    vi.mocked(tokenizeCard).mockResolvedValue({
      cardToken: 'tok_test_mid_qr',
      lastFour: '4242',
      brand: 'visa',
      expiryMonth: 12,
      expiryYear: 2030,
    });
  });

  afterEach(() => {
    sessionStorage.clear();
    clearCompletedPaymentOrder();
    resetPayment3dsAutoRedirectMemory();
    vi.useRealTimers();
  });

  it('stays on this payment page when Back would open checkout', () => {
    render(<PaymentPage />, { wrapper: createWrapper() });

    window.history.pushState({}, '', '/checkout?mode=buy-now');
    window.dispatchEvent(new PopStateEvent('popstate'));

    expect(mockReplace).toHaveBeenCalledWith(`/payment/${CHECKOUT_PAYMENT_ID}`);
    window.history.pushState({}, '', `/payment/${CHECKOUT_PAYMENT_ID}`);
  });

  it('does not trap Back onto payment after the order is paid', async () => {
    paymentState.payment = samplePaidPayment;

    render(<PaymentPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith(`/thank-you/${CHECKOUT_ORDER_ID}`);
    });
    mockReplace.mockClear();

    window.history.pushState({}, '', '/checkout?mode=buy-now');
    window.dispatchEvent(new PopStateEvent('popstate'));

    expect(mockReplace).not.toHaveBeenCalledWith(`/payment/${CHECKOUT_PAYMENT_ID}`);
  });

  it('revisiting a paid payment shows handoff and never the QR', async () => {
    paymentState.payment = samplePaidPayment;

    render(<PaymentPage />, { wrapper: createWrapper() });

    expect(screen.getByTestId('payment-paid-handoff')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'PromptPay QR Code' })).not.toBeInTheDocument();

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith(`/thank-you/${CHECKOUT_ORDER_ID}`);
    });
    expect(mockReplace).toHaveBeenCalledTimes(1);
  });

  it('redirects a superseded failed charge when orderStatus is paid', async () => {
    paymentState.payment = {
      ...sampleFailedCardPayment,
      orderStatus: 'paid',
    };

    render(<PaymentPage />, { wrapper: createWrapper() });

    expect(screen.getByTestId('payment-paid-handoff')).toBeInTheDocument();
    expect(screen.queryByText('ชำระเงินไม่สำเร็จ')).not.toBeInTheDocument();

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith(`/thank-you/${CHECKOUT_ORDER_ID}`);
    });
  });

  it('keeps the payment form when the order is still awaiting payment', async () => {
    paymentState.payment = samplePendingPayment;

    render(<PaymentPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByRole('img', { name: 'PromptPay QR Code' })).toBeInTheDocument();
    });
    expect(mockReplace).not.toHaveBeenCalledWith(`/thank-you/${CHECKOUT_ORDER_ID}`);
  });

  it('redirects from session when Back reopens a completed order payment', async () => {
    markPaymentOrderCompleted(CHECKOUT_ORDER_ID);
    paymentState.payment = {
      ...samplePendingPayment,
      status: 'failed',
      orderStatus: 'pending_payment',
    };

    render(<PaymentPage />, { wrapper: createWrapper() });

    expect(screen.getByTestId('payment-paid-handoff')).toBeInTheDocument();
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith(`/thank-you/${CHECKOUT_ORDER_ID}`);
    });
  });

  it('redirects to thank-you when subscription reports paid status', async () => {
    server.use(
      graphql.query('Payment', () => {
        return HttpResponse.json({
          data: { payment: samplePendingPayment },
        });
      }),
    );

    const { rerender } = render(<PaymentPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByRole('img', { name: 'PromptPay QR Code' })).toBeInTheDocument();
    });

    paymentState.payment = samplePaidPayment;
    rerender(<PaymentPage />);

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith(`/thank-you/${CHECKOUT_ORDER_ID}`);
    });
    expect(mockReplace).toHaveBeenCalledTimes(1);
  });

  it('return alone with pending status shows waiting, not thank-you (BC-5 / AC-007)', async () => {
    sessionStorage.setItem(threeDSAutoRedirectStorageKey(CHECKOUT_PAYMENT_ID), AUTHORIZE_URI);
    paymentState.payment = samplePendingCardPayment;

    render(<PaymentPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByTestId('payment-waiting-after-return')).toBeInTheDocument();
    });

    expect(mockReplace).not.toHaveBeenCalled();
    expect(screen.queryByText('ชำระเงินสำเร็จ กำลังเปลี่ยนหน้า...')).not.toBeInTheDocument();
    expect(screen.getByText('กำลังยืนยันการชำระเงิน...')).toBeInTheDocument();
  });

  it('paid handoff navigates thank-you once even after prior pending paint', async () => {
    sessionStorage.setItem(threeDSAutoRedirectStorageKey(CHECKOUT_PAYMENT_ID), AUTHORIZE_URI);
    paymentState.payment = samplePendingCardPayment;

    const { rerender } = render(<PaymentPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByTestId('payment-waiting-after-return')).toBeInTheDocument();
    });

    paymentState.payment = {
      ...samplePendingCardPayment,
      status: 'paid',
    };
    rerender(<PaymentPage />);

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith(`/thank-you/${CHECKOUT_ORDER_ID}`);
    });
    expect(mockReplace).toHaveBeenCalledTimes(1);
  });

  it('bank transfer status check refetches and stays on page while pending', async () => {
    const user = userEvent.setup();
    mockRefetchPayment.mockResolvedValue(undefined);
    paymentState.payment = {
      ...samplePendingPayment,
      paymentMethod: 'bank_transfer',
      qrCodeUrl: null,
      authorizeUri: null,
      expiresAt: null,
    };

    render(<PaymentPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'ตรวจสอบสถานะการชำระเงิน' })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'ตรวจสอบสถานะการชำระเงิน' }));

    await waitFor(() => {
      expect(mockRefetchPayment).toHaveBeenCalledTimes(1);
    });
    expect(mockReplace).not.toHaveBeenCalledWith(`/thank-you/${CHECKOUT_ORDER_ID}`);
    expect(paymentState.payment.status).toBe('pending');
  });

  it('bank transfer status check navigates to thank-you after refetch returns paid', async () => {
    const user = userEvent.setup();
    mockRefetchPayment.mockResolvedValue(undefined);
    paymentState.payment = {
      ...samplePendingPayment,
      paymentMethod: 'bank_transfer',
      qrCodeUrl: null,
      authorizeUri: null,
      expiresAt: null,
    };

    const { rerender } = render(<PaymentPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'ตรวจสอบสถานะการชำระเงิน' })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'ตรวจสอบสถานะการชำระเงิน' }));

    paymentState.payment = {
      ...samplePendingBankTransferPayment,
      status: 'paid',
    };
    rerender(<PaymentPage />);

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith(`/thank-you/${CHECKOUT_ORDER_ID}`);
    });
  });

  it('PromptPay QR wait has no complete CTA and does not navigate to thank-you', async () => {
    paymentState.payment = samplePendingPayment;

    render(<PaymentPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByRole('img', { name: 'PromptPay QR Code' })).toBeInTheDocument();
    });

    expect(screen.queryByRole('button', { name: 'ชำระเงินเสร็จสิ้น' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'ตรวจสอบสถานะการชำระเงิน' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'เปลี่ยนช่องทางการชำระเงิน' })).toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalledWith(`/thank-you/${CHECKOUT_ORDER_ID}`);
  });

  it('falls back to paymentByOrderId when payment id lookup is not found', async () => {
    server.use(
      graphql.query('Payment', () => {
        return HttpResponse.json({
          errors: [
            {
              message: 'Payment not found',
              extensions: { code: 'PAYMENT_NOT_FOUND' },
            },
          ],
        });
      }),
      graphql.query('PaymentByOrderId', ({ variables }) => {
        expect(variables).toMatchObject({ orderId: CHECKOUT_PAYMENT_ID });
        return HttpResponse.json({
          data: { paymentByOrderId: samplePendingPayment },
        });
      }),
    );

    render(<PaymentPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByRole('img', { name: 'PromptPay QR Code' })).toBeInTheDocument();
    });
  });

  it('pending-after-return retry navigates to new paymentId (AC-009 / SameOrderCreatePayment)', async () => {
    const user = userEvent.setup();
    sessionStorage.setItem(threeDSAutoRedirectStorageKey(CHECKOUT_PAYMENT_ID), AUTHORIZE_URI);
    paymentState.payment = samplePendingCardPayment;

    render(<PaymentPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByTestId('payment-waiting-after-return')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'เปลี่ยนวิธีชำระเงิน' }));
    await submitPromptPayRetry(user);

    await waitFor(() => {
      expect(mockCreatePayment).toHaveBeenCalledWith({
        orderId: CHECKOUT_ORDER_ID,
        currency: 'THB',
        paymentMethod: 'promptpay',
      });
    });

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(`/payment/${CHECKOUT_RETRY_PAYMENT_ID}`);
    });
    expect(mockPush).not.toHaveBeenCalledWith(`/payment/${CHECKOUT_PAYMENT_ID}`);
    expect(sessionStorage.getItem(threeDSAutoRedirectStorageKey(CHECKOUT_PAYMENT_ID))).toBeNull();
  });

  it('failed path retry navigates to new paymentId (AC-009)', async () => {
    const user = userEvent.setup();
    paymentState.payment = sampleFailedCardPayment;

    render(<PaymentPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByTestId('payment-retry-panel')).toBeInTheDocument();
    });

    await submitPromptPayRetry(user);

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(`/payment/${CHECKOUT_RETRY_PAYMENT_ID}`);
    });
    expect(mockPush).not.toHaveBeenCalledWith(`/payment/${CHECKOUT_PAYMENT_ID}`);
  });

  it('mutation error stays on panel without navigation', async () => {
    const user = userEvent.setup();
    mockCreatePayment.mockRejectedValue(new Error('create payment failed'));
    paymentState.payment = sampleFailedCardPayment;

    render(<PaymentPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByTestId('payment-retry-panel')).toBeInTheDocument();
    });

    await submitPromptPayRetry(user);

    await waitFor(() => {
      expect(screen.getByText('ไม่สามารถสร้างการชำระเงินได้')).toBeInTheDocument();
    });
    expect(mockPush).not.toHaveBeenCalled();
    expect(screen.getByTestId('payment-retry-panel')).toBeInTheDocument();
  });

  it('same payment id response does not soft-succeed navigate (BC-1)', async () => {
    const user = userEvent.setup();
    mockCreatePayment.mockResolvedValue({
      ...samplePendingCardPayment,
      id: CHECKOUT_PAYMENT_ID,
    });
    paymentState.payment = sampleFailedCardPayment;

    render(<PaymentPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByTestId('payment-retry-panel')).toBeInTheDocument();
    });

    await submitPromptPayRetry(user);

    await waitFor(() => {
      expect(
        screen.getByText('ไม่สามารถสร้างการชำระเงินใหม่ได้ กรุณาลองใหม่อีกครั้ง'),
      ).toBeInTheDocument();
    });
    expect(mockPush).not.toHaveBeenCalled();
  });

  // ---------------------------------------------------------------------------
  // Mid-QR journey spots (payment-page parent pattern)
  // ---------------------------------------------------------------------------
  // Parent harness uses vi.mock(useCheckout / usePayment / next/navigation) instead of MSW
  // createPayment GraphQL — intentional exception so PaymentPage.handleRetryPayment wiring
  // (createPayment → resolveNewPaymentId → router.push) is isolated from Apollo transport.
  // Fixture-e2e Journey 1 owns MSW createPayment multi-step coverage when promoted.
  //
  // Mid-QR AC-017: card switch → new paymentId + clear prior 3DS key
  // Journey AC: "When Mid-QR pending PromptPay is live, customer expands เปลี่ยนวิธีชำระเงิน,
  // submits card (PromptPay hidden while QR live), and createPayment returns a NEW paymentId,
  // then storefront clears prior 3DS one-shot key and router.push(/payment/{newId})"
  // Behavior: expand Mid-QR → submit card → mockCreatePayment(same orderId) → mockPush new id;
  // prior 3DS session key cleared; thank-you replace not called
  // @category: integration
  // @lane: integration
  // @dependency: vi.mock parent-pattern intentional exception vs MSW — createPayment + creatingPayment
  //   via useCheckout mock; payment fixture via usePayment mock; MSW unused for createPayment here
  // @complexity: medium
  // ROI: covers SameOrderCreatePaymentRetry navigate + 3DS key clear at PaymentPage boundary
  it('Mid-QR submit navigates to new paymentId and clears prior 3DS key (AC-017)', async () => {
    const user = userEvent.setup();
    sessionStorage.setItem(threeDSAutoRedirectStorageKey(CHECKOUT_PAYMENT_ID), AUTHORIZE_URI);
    paymentState.payment = samplePendingPayment;

    render(<PaymentPage />, { wrapper: createWrapper() });

    await expandMidQrChangeMethod(user);
    await submitMidQrCardRetry(user);

    await waitFor(() => {
      expect(mockCreatePayment).toHaveBeenCalledWith({
        orderId: CHECKOUT_ORDER_ID,
        currency: 'THB',
        paymentMethod: 'credit_card',
        cardToken: 'tok_test_mid_qr',
        cardSecurityCodeCipher: 'rsa:v1:cvv-123',
      });
    });

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(`/payment/${CHECKOUT_RETRY_PAYMENT_ID}`);
    });
    expect(mockPush).not.toHaveBeenCalledWith(`/payment/${CHECKOUT_PAYMENT_ID}`);
    expect(mockReplace).not.toHaveBeenCalledWith(`/thank-you/${CHECKOUT_ORDER_ID}`);
    expect(sessionStorage.getItem(threeDSAutoRedirectStorageKey(CHECKOUT_PAYMENT_ID))).toBeNull();
  });

  // Mid-QR method matrix: COD is not offered; PromptPay hidden while live QR (hidePromptPay)
  // @category: integration
  // @lane: integration
  it('Mid-QR change panel does not offer COD', async () => {
    const user = userEvent.setup();
    paymentState.payment = samplePendingPayment;

    render(<PaymentPage />, { wrapper: createWrapper() });

    await expandMidQrChangeMethod(user);

    expect(screen.queryByRole('radio', { name: /QR Code \/ PromptPay/i })).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Credit \/ Debit Card/i })).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: /เก็บเงินปลายทาง/i })).not.toBeInTheDocument();
  });

  // Mid-QR AC-023: submit disabled while createPayment / retrySubmitting in flight
  // Journey AC: "While retrySubmitting (creatingPayment) is true on Mid-QR expanded panel,
  // submit ยืนยันการชำระเงิน is disabled"
  // Behavior: expand Mid-QR → drive checkoutState.creatingPayment=true (PaymentPage wires
  // retrySubmitting={creatingPayment}) → assert submit disabled. Deferred mockCreatePayment is
  // unused here because Apollo loading is not live under vi.mock; controllable creatingPayment
  // is the intentional parent-pattern way to assert the wiring.
  // @category: integration
  // @lane: integration
  // @dependency: vi.mock parent-pattern intentional exception vs MSW — controllable creatingPayment
  //   on useCheckout mock proves PaymentPage→retrySubmitting wiring (MSW cannot drive Apollo
  //   loading flag under this parent vi.mock harness)
  // @complexity: low
  // ROI: AC-023 double-submit guard at PaymentPage boundary (panel unit already covers localSubmitting)
  it('Mid-QR submit disabled while creatingPayment in flight (AC-023)', async () => {
    const user = userEvent.setup();
    paymentState.payment = samplePendingPayment;

    const { rerender } = render(<PaymentPage />, { wrapper: createWrapper() });

    await expandMidQrChangeMethod(user);
    expect(screen.getByRole('button', { name: 'ยืนยันการชำระเงิน' })).toBeEnabled();

    checkoutState.creatingPayment = true;
    rerender(<PaymentPage />);

    // Checkout-like processing stage replaces recovery chrome while createPayment is in flight.
    expect(screen.getByTestId('payment-retry-processing')).toBeInTheDocument();
    expect(screen.getByText('กำลังดำเนินการ...')).toBeInTheDocument();
    expect(screen.getByTestId('payment-retry-panel')).not.toBeVisible();
  });

  // Mid-QR BC-1: same payment id stays expanded with error (no soft-success navigate)
  // Journey AC: "When Mid-QR createPayment returns the SAME paymentId, then inline error,
  // panel stays expanded, no router.push"
  // Behavior: expand → PromptPay submit → same-id mock → Thai same-id error; no push; QR still visible
  // @category: integration
  // @lane: integration
  // @dependency: vi.mock parent-pattern intentional exception vs MSW — createPayment resolved value
  //   shape controlled via useCheckout mock (same-id rejection is resolveNewPaymentId client path)
  // @complexity: medium
  // ROI: documents D002 soft-resume risk at PaymentPage Mid-QR boundary
  it('Mid-QR same payment id stays expanded with error and does not navigate (BC-1)', async () => {
    const user = userEvent.setup();
    mockCreatePayment.mockResolvedValue({
      ...samplePendingPayment,
      id: CHECKOUT_PAYMENT_ID,
    });
    paymentState.payment = samplePendingPayment;

    render(<PaymentPage />, { wrapper: createWrapper() });

    await expandMidQrChangeMethod(user);
    await submitMidQrCardRetry(user);

    await waitFor(() => {
      expect(
        screen.getByText('ไม่สามารถสร้างการชำระเงินใหม่ได้ กรุณาลองใหม่อีกครั้ง'),
      ).toBeInTheDocument();
    });
    expect(mockPush).not.toHaveBeenCalled();
    expect(screen.getByTestId('payment-retry-panel')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'เปลี่ยนช่องทางการชำระเงิน' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByRole('img', { name: 'PromptPay QR Code' })).toBeInTheDocument();
  });

  // Mid-QR AC-011: fail-open success navigates new id without cancel-only blocking modal
  // Journey AC: "When createPayment returns a distinct new payment (cancel failure server-side /
  // fail-open), then navigate new id and never show a cancel-only blocking dialog"
  // Behavior: expand → card submit → new id → mockPush; no dialog / cancel-failure copy
  // @category: integration
  // @lane: integration
  // @dependency: vi.mock parent-pattern intentional exception vs MSW — fail-open is invisible on
  //   client (success payload only); cancel Omise side-effect not asserted here (N/A FE)
  // @complexity: low
  // ROI: AC-011 no cancel-only modal at PaymentPage Mid-QR success path
  it('Mid-QR fail-open success navigates new id without cancel-only blocking modal (AC-011)', async () => {
    const user = userEvent.setup();
    // Fail-open: createPayment still returns a distinct new payment (cancel failure is server-side).
    mockCreatePayment.mockResolvedValue(sampleRetryPendingPayment);
    paymentState.payment = samplePendingPayment;

    render(<PaymentPage />, { wrapper: createWrapper() });

    await expandMidQrChangeMethod(user);
    await submitMidQrCardRetry(user);

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(`/payment/${CHECKOUT_RETRY_PAYMENT_ID}`);
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText(/ยกเลิกการชำระเงินไม่สำเร็จ/i)).not.toBeInTheDocument();
  });
});
