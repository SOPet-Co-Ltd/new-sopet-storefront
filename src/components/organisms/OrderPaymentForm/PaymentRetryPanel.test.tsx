import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { graphql, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PaymentRetryPanel } from './PaymentRetryPanel';
import { PaymentFailedState } from './PaymentFailedState';
import { PaymentWaitingAfterReturnState } from './PaymentWaitingAfterReturnState';
import { useAuth } from '@/lib/hooks/useAuth';
import { usePaymentMethods } from '@/lib/hooks/usePaymentMethods';
import { tokenizeCard } from '@/lib/payment/beam';
import { CARD_PAYMENT_NETWORK_TIMEOUT_MESSAGE } from '@/lib/payment/cardPaymentNetwork';
import { encryptCardSecurityCodeTransport } from '@/lib/payment/cardTransport';
import { createApolloTestWrapper } from '@/test/createApolloTestWrapper';
import { server } from '@/test/mocks/server';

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

vi.mock('@/lib/payment/beam', async () => {
  const actual = await vi.importActual<typeof import('@/lib/payment/beam')>('@/lib/payment/beam');
  return {
    ...actual,
    tokenizeCard: vi.fn(),
  };
});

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

function renderWithApollo(ui: React.ReactElement) {
  const Wrapper = createApolloTestWrapper();
  return render(<Wrapper>{ui}</Wrapper>);
}

describe('PaymentRetryPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('default: shows PromptPay and card only (no COD, no bank transfer when disabled)', async () => {
    renderWithApollo(<PaymentRetryPanel />);

    expect(screen.getByTestId('payment-retry-panel')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /QR Code \/ PromptPay/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Credit \/ Debit Card/i })).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: /เก็บเงินปลายทาง/i })).not.toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByTestId('payment-method-bank_transfer')).not.toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'ยืนยันการชำระเงิน' })).toBeInTheDocument();
  });

  it('shows bank_transfer when admin bank details are configured', async () => {
    server.use(
      graphql.query('BankTransferDetails', () =>
        HttpResponse.json({
          data: {
            bankTransferDetails: {
              bankName: 'ธนาคารกสิกรไทย',
              accountName: 'SOPET',
              accountNumber: '123-4-56789-0',
            },
          },
        }),
      ),
    );

    renderWithApollo(<PaymentRetryPanel />);

    expect(await screen.findByTestId('payment-method-bank_transfer')).toBeInTheDocument();
  });

  it('hideBankTransfer: omits bank transfer even when configured', async () => {
    server.use(
      graphql.query('BankTransferDetails', () =>
        HttpResponse.json({
          data: {
            bankTransferDetails: {
              bankName: 'ธนาคารกสิกรไทย',
              accountName: 'SOPET',
              accountNumber: '123-4-56789-0',
            },
          },
        }),
      ),
    );

    renderWithApollo(<PaymentRetryPanel hideBankTransfer />);

    await waitFor(() => {
      expect(screen.getByTestId('payment-method-card')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('payment-method-bank_transfer')).not.toBeInTheDocument();
  });

  it('submits bank_transfer when selected', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    server.use(
      graphql.query('BankTransferDetails', () =>
        HttpResponse.json({
          data: {
            bankTransferDetails: {
              bankName: 'ธนาคารกสิกรไทย',
              accountName: 'SOPET',
              accountNumber: '123-4-56789-0',
            },
          },
        }),
      ),
    );

    renderWithApollo(<PaymentRetryPanel onSubmit={onSubmit} />);

    await user.click(await screen.findByTestId('payment-method-bank_transfer'));
    await user.click(screen.getByRole('button', { name: 'ยืนยันการชำระเงิน' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ paymentMethod: 'bank_transfer' }));
  });

  it('hidePromptPay: shows card only (mid-QR active wait)', () => {
    renderWithApollo(<PaymentRetryPanel hidePromptPay />);

    expect(screen.queryByRole('radio', { name: /QR Code \/ PromptPay/i })).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Credit \/ Debit Card/i })).toBeInTheDocument();
  });

  it('heading uses text-gray-900 for AA contrast (UI Spec lock)', () => {
    renderWithApollo(<PaymentRetryPanel />);

    const heading = screen.getByRole('heading', { name: 'เลือกวิธีชำระเงินใหม่' });
    expect(heading).toHaveClass('text-lg');
    expect(heading).toHaveClass('font-semibold');
    expect(heading).toHaveClass('text-gray-900');
    expect(heading).not.toHaveClass('text-sop-primary-500');

    const submitButton = screen.getByRole('button', { name: 'ยืนยันการชำระเงิน' });
    expect(submitButton).toHaveClass('h-[48px]');
  });

  it('empty saved cards → new-card form only when card selected (empty state)', async () => {
    const user = userEvent.setup();
    renderWithApollo(<PaymentRetryPanel />);

    await user.click(screen.getByTestId('payment-method-card'));

    expect(screen.getByTestId('checkout-card-payment-form')).toBeInTheDocument();
    expect(screen.queryByText('บัตรที่บันทึกไว้')).not.toBeInTheDocument();
  });

  it('loading: disables submit and shows loading while in-flight (double-submit guard)', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          setTimeout(resolve, 200);
        }),
    );

    renderWithApollo(<PaymentRetryPanel onSubmit={onSubmit} />);

    await user.click(screen.getByTestId('payment-method-promptpay'));
    await user.click(screen.getByRole('button', { name: 'ยืนยันการชำระเงิน' }));

    const submitButton = screen.getByRole('button', { name: 'ยืนยันการชำระเงิน' });
    expect(submitButton).toBeDisabled();

    await user.click(submitButton);
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  });

  it('onSubmittingChange fires true then false when submit fails', async () => {
    const user = userEvent.setup();
    const onSubmittingChange = vi.fn();
    const onSubmit = vi.fn().mockRejectedValue(new Error('create failed'));

    renderWithApollo(
      <PaymentRetryPanel onSubmit={onSubmit} onSubmittingChange={onSubmittingChange} />,
    );

    await user.click(screen.getByTestId('payment-method-promptpay'));
    await user.click(screen.getByRole('button', { name: 'ยืนยันการชำระเงิน' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmittingChange).toHaveBeenCalledWith(true);
    await waitFor(() => expect(onSubmittingChange).toHaveBeenCalledWith(false));
  });

  it('invalid option: unsupported payment method is rejected and onSubmit not fired', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    renderWithApollo(
      <PaymentRetryPanel onSubmit={onSubmit} initialPaymentMethod={'paypal' as never} />,
    );

    await user.click(screen.getByRole('button', { name: 'ยืนยันการชำระเงิน' }));

    expect(screen.getByRole('alert')).toHaveTextContent(/Unsupported payment method|ไม่รองรับ/i);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('error: surfaces submitError while preserving selected method', async () => {
    const user = userEvent.setup();
    renderWithApollo(<PaymentRetryPanel submitError="ไม่สามารถสร้างการชำระเงินได้" />);

    await user.click(screen.getByTestId('payment-method-promptpay'));

    expect(screen.getByRole('alert')).toHaveTextContent('ไม่สามารถสร้างการชำระเงินได้');
    expect(screen.getByTestId('payment-method-promptpay')).toHaveAttribute('aria-checked', 'true');
  });

  it('external isSubmitting disables double-submit and card fields', async () => {
    const user = userEvent.setup();
    renderWithApollo(<PaymentRetryPanel isSubmitting />);

    expect(screen.getByRole('button', { name: 'ยืนยันการชำระเงิน' })).toBeDisabled();
    expect(screen.getByTestId('payment-method-promptpay')).toBeDisabled();
    expect(screen.getByTestId('payment-method-card')).toBeDisabled();

    // Card form mounts only after selection; external lock must still block method switch.
    await user.click(screen.getByTestId('payment-method-card'));
    expect(screen.queryByTestId('checkout-card-payment-form')).not.toBeInTheDocument();
  });

  it('external isSubmitting disables card form when card already selected', () => {
    renderWithApollo(<PaymentRetryPanel isSubmitting initialPaymentMethod="card" />);

    expect(screen.getByTestId('card-number-input')).toBeDisabled();
    expect(screen.getByTestId('card-name-input')).toBeDisabled();
    expect(screen.getByTestId('card-expiry-input')).toBeDisabled();
    expect(screen.getByTestId('card-cvv-input')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'ยืนยันการชำระเงิน' })).toBeDisabled();
  });
});

describe('PaymentFailedState entry (expanded by default)', () => {
  it('renders PaymentRetryPanel expanded without requiring CTA click', () => {
    renderWithApollo(<PaymentFailedState isQrExpired={false} />);

    expect(screen.getByText('การชำระเงินไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')).toBeInTheDocument();
    expect(screen.getByTestId('payment-retry-panel')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'เปลี่ยนวิธีชำระเงิน' })).not.toBeInTheDocument();
  });
});

describe('PaymentWaitingAfterReturnState entry (collapsed)', () => {
  it('hides PaymentRetryPanel behind เปลี่ยนวิธีชำระเงิน until expanded', async () => {
    const user = userEvent.setup();
    renderWithApollo(
      <PaymentWaitingAfterReturnState
        authorizeUri="https://pay.omise.co/offsites/ofsp_test/pay"
        amountLabel="฿100.00"
      />,
    );

    expect(screen.queryByTestId('payment-retry-panel')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'เปลี่ยนวิธีชำระเงิน' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'เปลี่ยนวิธีชำระเงิน' }));

    expect(screen.getByTestId('payment-retry-panel')).toBeInTheDocument();
    expect(screen.queryByTestId('payment-retry-stub')).not.toBeInTheDocument();
  });
});

describe('PaymentRetryPanel saved card CVV', () => {
  const savedMethod = {
    id: 'saved-card-1',
    brand: 'visa',
    lastFour: '4242',
    expiryMonth: 12,
    expiryYear: 2030,
    isDefault: true,
    psp: 'beam',
  };

  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue({
      customer: { id: 'cust-1' } as never,
      isAuthenticated: true,
      isLoading: false,
      pendingDeletion: false,
      sendOtp: vi.fn(),
      verifyOtp: vi.fn(),
      reactivateAccount: vi.fn(),
      logout: vi.fn(),
    } as unknown as ReturnType<typeof useAuth>);
    vi.mocked(usePaymentMethods).mockReturnValue({
      paymentMethods: [savedMethod],
      loading: false,
      error: undefined,
      refetch: vi.fn(),
      addPaymentMethod: vi.fn(),
      deletePaymentMethod: vi.fn(),
      setDefaultPaymentMethod: vi.fn(),
    } as unknown as ReturnType<typeof usePaymentMethods>);
    vi.mocked(encryptCardSecurityCodeTransport).mockImplementation(
      async (cvv: string) => `rsa:v1:cvv-${cvv}`,
    );
  });

  afterEach(() => {
    vi.mocked(useAuth).mockReset();
    vi.mocked(usePaymentMethods).mockReset();
  });

  it('opens CVV modal for a saved card and submits CVV with savedPaymentMethodId', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    renderWithApollo(<PaymentRetryPanel onSubmit={onSubmit} amountLabel="฿907.00" />);

    await user.click(screen.getByTestId('payment-method-card'));
    expect(screen.queryByTestId('saved-card-cvv-input')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'ยืนยันการชำระเงิน' }));
    expect(await screen.findByTestId('saved-card-cvv-modal')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(screen.getByTestId('saved-card-cvv-modal-input'), '456');
    await user.click(screen.getByTestId('saved-card-cvv-modal-confirm'));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        paymentMethod: 'credit_card',
        savedPaymentMethodId: 'saved-card-1',
        cardSecurityCodeCipher: 'rsa:v1:cvv-456',
      }),
    );
  });

  it('disables confirm while CVV encryption is pending and ignores a second click', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    let resolveEncrypt!: (value: string) => void;
    let encryptCalls = 0;
    vi.mocked(encryptCardSecurityCodeTransport).mockImplementation(
      () =>
        new Promise<string>((resolve) => {
          encryptCalls += 1;
          resolveEncrypt = resolve;
        }),
    );

    renderWithApollo(<PaymentRetryPanel onSubmit={onSubmit} amountLabel="฿907.00" />);

    await user.click(screen.getByTestId('payment-method-card'));
    await user.click(screen.getByRole('button', { name: 'ยืนยันการชำระเงิน' }));
    await user.type(screen.getByTestId('saved-card-cvv-modal-input'), '456');

    encryptCalls = 0;
    await user.click(screen.getByTestId('saved-card-cvv-modal-confirm'));

    const submitButton = await screen.findByRole('button', { name: 'ยืนยันการชำระเงิน' });
    await waitFor(() => expect(submitButton).toBeDisabled());
    // One in-flight encrypt (click-through onto the panel button is blocked by the lock).
    expect(encryptCalls).toBe(1);

    const encryptCallsWhilePending = encryptCalls;
    await user.click(submitButton);
    expect(encryptCalls).toBe(encryptCallsWhilePending);
    expect(onSubmit).not.toHaveBeenCalled();

    resolveEncrypt('rsa:v1:cvv-456');
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  });

  it('re-enables confirm and shows an error when CVV encryption fails', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const { CardPaymentNetworkError } = await import('@/lib/payment/cardPaymentNetwork');
    vi.mocked(encryptCardSecurityCodeTransport).mockRejectedValue(new CardPaymentNetworkError());

    renderWithApollo(<PaymentRetryPanel onSubmit={onSubmit} amountLabel="฿907.00" />);

    await user.click(screen.getByTestId('payment-method-card'));
    await user.click(screen.getByRole('button', { name: 'ยืนยันการชำระเงิน' }));
    await user.type(screen.getByTestId('saved-card-cvv-modal-input'), '456');
    await user.click(screen.getByTestId('saved-card-cvv-modal-confirm'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      CARD_PAYMENT_NETWORK_TIMEOUT_MESSAGE,
    );
    expect(screen.getByRole('button', { name: 'ยืนยันการชำระเงิน' })).toBeEnabled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('passes saveCard with new-card tokenize and does not call addPaymentMethod', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const addPaymentMethod = vi.fn();
    vi.mocked(tokenizeCard).mockResolvedValue({
      cardToken: 'beam_tok_retry',
      lastFour: '4242',
      brand: 'visa',
      expiryMonth: 12,
      expiryYear: 2030,
    });
    vi.mocked(usePaymentMethods).mockReturnValue({
      paymentMethods: [],
      loading: false,
      error: undefined,
      refetch: vi.fn(),
      addPaymentMethod,
      deletePaymentMethod: vi.fn(),
      setDefaultPaymentMethod: vi.fn(),
    } as unknown as ReturnType<typeof usePaymentMethods>);
    vi.mocked(useAuth).mockReturnValue({
      customer: { id: 'cust-1' } as never,
      isAuthenticated: true,
      isLoading: false,
      pendingDeletion: false,
      sendOtp: vi.fn(),
      verifyOtp: vi.fn(),
      reactivateAccount: vi.fn(),
      logout: vi.fn(),
    } as unknown as ReturnType<typeof useAuth>);

    renderWithApollo(<PaymentRetryPanel onSubmit={onSubmit} initialPaymentMethod="card" />);

    await user.type(screen.getByTestId('card-number-input'), '4242424242424242');
    await user.type(screen.getByTestId('card-name-input'), 'Test User');
    await user.type(screen.getByTestId('card-expiry-input'), '12/30');
    await user.type(screen.getByTestId('card-cvv-input'), '123');
    const saveCheckbox = screen.getByRole('checkbox', {
      name: 'บันทึกไว้ใช้ครั้งถัดไป และตั้งเป็นค่าเริ่มต้น',
    });
    expect(saveCheckbox).not.toBeChecked();
    await user.click(saveCheckbox);
    expect(saveCheckbox).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'ยืนยันการชำระเงิน' }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        paymentMethod: 'credit_card',
        cardToken: 'beam_tok_retry',
        cardSecurityCodeCipher: 'rsa:v1:cvv-123',
        saveCard: {
          cardCipher: 'rsa:v1:card-cipher',
          isDefault: true,
        },
      }),
    );
    expect(JSON.stringify(onSubmit.mock.calls[0]?.[0])).not.toContain('4242424242424242');
    expect(addPaymentMethod).not.toHaveBeenCalled();
  });
});
