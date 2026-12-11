import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '@/lib/hooks/useAuth';
import { usePaymentMethods } from '@/lib/hooks/usePaymentMethods';
import { CheckoutProvider } from '@/lib/providers/CheckoutProvider';
import { createApolloTestWrapper } from '@/test/createApolloTestWrapper';
import { CheckoutPaymentSelection } from './CheckoutPaymentSelection';
import {
  isCheckoutCardPaymentReady,
  prepareCardPayment,
  registerCheckoutCardPaymentBridge,
  SaveNewCardBeforePayError,
} from './checkoutCardPaymentBridge';

vi.mock('@/lib/payment/cardTransport', () => ({
  encryptCardTransportPayload: vi.fn(async () => 'rsa:v1:card-cipher'),
}));

vi.mock('@/lib/hooks/useAuth', () => ({
  useAuth: vi.fn(() => ({
    customer: { id: 'cust-1' },
    isAuthenticated: true,
    isLoading: false,
    pendingDeletion: false,
    sendOtp: vi.fn(),
    verifyOtp: vi.fn(),
    reactivateAccount: vi.fn(),
    logout: vi.fn(),
  })),
}));

vi.mock('@/lib/payment/cardTransport', () => ({
  encryptCardTransportPayload: vi.fn(async () => 'rsa:v1:card-cipher'),
}));

vi.mock('@/lib/hooks/usePaymentMethods', () => ({
  usePaymentMethods: vi.fn(() => ({
    paymentMethods: [
      {
        id: 'saved-card-1',
        brand: 'visa',
        lastFour: '4242',
        expiryMonth: 12,
        expiryYear: 2030,
        isDefault: true,
        psp: 'beam',
      },
    ],
    loading: false,
    error: undefined,
    refetch: vi.fn(),
    addPaymentMethod: vi.fn(),
    deletePaymentMethod: vi.fn(),
    setDefaultPaymentMethod: vi.fn(),
  })),
}));

vi.mock('@/lib/hooks/useCheckoutTotals', () => ({
  useCheckoutTotals: vi.fn(() => ({
    subtotal: 907,
    itemCount: 1,
    storeDiscountTotal: 0,
    storeDiscountByStoreId: {},
    platformPromotionDiscount: 0,
    totalDiscount: 0,
    shippingFeeTotal: 0,
    finalPrice: 907,
    savingsTotal: 0,
    isShippingComplete: true,
  })),
}));

vi.mock('@/lib/hooks/useCheckoutCartSelection', () => ({
  useCheckoutCartSelection: vi.fn(() => ({
    selectedItemCount: 1,
    selectedSubtotal: 907,
    selectedItemsByStore: [],
  })),
}));

function renderSelection() {
  const Wrapper = createApolloTestWrapper();
  return render(
    <Wrapper>
      <CheckoutProvider>
        <CheckoutPaymentSelection />
      </CheckoutProvider>
    </Wrapper>,
  );
}

describe('CheckoutPaymentSelection saved card CVV', () => {
  beforeEach(() => {
    registerCheckoutCardPaymentBridge(null);
  });

  afterEach(() => {
    registerCheckoutCardPaymentBridge(null);
  });

  it('opens the CVV modal when paying with a selected saved card', async () => {
    const user = userEvent.setup();
    renderSelection();

    await user.click(await screen.findByTestId('payment-method-card'));
    expect(screen.queryByTestId('saved-card-cvv-input')).not.toBeInTheDocument();

    await waitFor(() => expect(isCheckoutCardPaymentReady()).toBe(true));

    const preparePromise = prepareCardPayment();
    expect(await screen.findByTestId('saved-card-cvv-modal')).toBeInTheDocument();

    await user.type(screen.getByTestId('saved-card-cvv-modal-input'), '123');
    await user.click(screen.getByTestId('saved-card-cvv-modal-confirm'));

    await expect(preparePromise).resolves.toEqual({
      type: 'saved',
      savedPaymentMethodId: 'saved-card-1',
      cardSecurityCode: '123',
    });
  });

  it('does not auto-check save-for-next-time when the signed-in shopper has no card yet', async () => {
    const user = userEvent.setup();
    vi.mocked(usePaymentMethods).mockReturnValue({
      paymentMethods: [],
      loading: false,
      error: undefined,
      refetch: vi.fn(),
      addPaymentMethod: vi.fn(),
      deletePaymentMethod: vi.fn(),
      setDefaultPaymentMethod: vi.fn(),
    });

    renderSelection();
    await user.click(await screen.findByTestId('payment-method-card'));

    expect(
      screen.getByRole('checkbox', { name: 'บันทึกไว้ใช้ครั้งถัดไป และตั้งเป็นค่าเริ่มต้น' }),
    ).not.toBeChecked();
  });

  it('sets isDefault when บันทึก is tapped with ตั้งเป็นค่าเริ่มต้น checked', async () => {
    const user = userEvent.setup();
    const addPaymentMethod = vi.fn(async () => ({
      id: 'saved-card-2',
      brand: 'visa',
      lastFour: '1111',
      expiryMonth: 12,
      expiryYear: 2030,
      isDefault: true,
      psp: 'beam',
    }));
    const setDefaultPaymentMethod = vi.fn();

    vi.mocked(usePaymentMethods).mockReturnValue({
      paymentMethods: [
        {
          id: 'saved-card-1',
          brand: 'visa',
          lastFour: '4242',
          expiryMonth: 12,
          expiryYear: 2030,
          isDefault: true,
          psp: 'beam',
        },
      ],
      loading: false,
      error: undefined,
      refetch: vi.fn(),
      addPaymentMethod,
      deletePaymentMethod: vi.fn(),
      setDefaultPaymentMethod,
    });

    renderSelection();
    await user.click(await screen.findByTestId('payment-method-card'));
    await user.click(await screen.findByTestId('checkout-add-new-card-button'));
    await user.type(screen.getByTestId('card-number-input'), '4111111111111111');
    await user.type(screen.getByTestId('card-name-input'), 'Test User');
    await user.type(screen.getByTestId('card-expiry-input'), '1230');
    expect(screen.queryByTestId('card-cvv-input')).not.toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: 'ตั้งเป็นค่าเริ่มต้น' }));
    await user.click(screen.getByTestId('checkout-save-card-button'));

    await waitFor(() =>
      expect(addPaymentMethod).toHaveBeenCalledWith({
        cardCipher: 'rsa:v1:card-cipher',
        isDefault: true,
      }),
    );
    expect(setDefaultPaymentMethod).not.toHaveBeenCalled();
  });

  it('highlights บันทึก when pay is attempted on a new card form with saved cards', async () => {
    const user = userEvent.setup();
    vi.mocked(usePaymentMethods).mockReturnValue({
      paymentMethods: [
        {
          id: 'saved-card-1',
          brand: 'visa',
          lastFour: '4242',
          expiryMonth: 12,
          expiryYear: 2030,
          isDefault: true,
          psp: 'beam',
        },
      ],
      loading: false,
      error: undefined,
      refetch: vi.fn(),
      addPaymentMethod: vi.fn(),
      deletePaymentMethod: vi.fn(),
      setDefaultPaymentMethod: vi.fn(),
    });

    renderSelection();
    await user.click(await screen.findByTestId('payment-method-card'));
    await user.click(await screen.findByTestId('checkout-add-new-card-button'));
    await user.type(screen.getByTestId('card-number-input'), '4111111111111111');
    await user.type(screen.getByTestId('card-name-input'), 'Test User');
    await user.type(screen.getByTestId('card-expiry-input'), '1230');
    expect(screen.queryByTestId('card-cvv-input')).not.toBeInTheDocument();

    await expect(prepareCardPayment()).rejects.toBeInstanceOf(SaveNewCardBeforePayError);
    await waitFor(() =>
      expect(screen.getByTestId('checkout-save-card-button')).toHaveClass('animate-pulse'),
    );
  });

  it('does not refetch payment methods when toggling the first-card save checkbox', async () => {
    const user = userEvent.setup();
    const refetch = vi.fn();
    vi.mocked(usePaymentMethods).mockImplementation(() => ({
      paymentMethods: [],
      loading: false,
      error: undefined,
      refetch: () => refetch(),
      addPaymentMethod: vi.fn(),
      deletePaymentMethod: vi.fn(),
      setDefaultPaymentMethod: vi.fn(),
    }));

    renderSelection();
    await user.click(await screen.findByTestId('payment-method-card'));

    const callsAfterOpenCard = refetch.mock.calls.length;
    expect(callsAfterOpenCard).toBeGreaterThanOrEqual(1);

    const checkbox = screen.getByRole('checkbox', {
      name: 'บันทึกไว้ใช้ครั้งถัดไป และตั้งเป็นค่าเริ่มต้น',
    });
    await user.click(checkbox);
    await user.click(checkbox);

    expect(refetch.mock.calls.length).toBe(callsAfterOpenCard);
  });

  it('keeps the first-card save label during a background payment-methods refetch', async () => {
    const user = userEvent.setup();
    let paymentMethodsLoading = false;
    vi.mocked(usePaymentMethods).mockImplementation(() => ({
      paymentMethods: [],
      loading: paymentMethodsLoading,
      error: undefined,
      refetch: vi.fn(),
      addPaymentMethod: vi.fn(),
      deletePaymentMethod: vi.fn(),
      setDefaultPaymentMethod: vi.fn(),
    }));

    const Wrapper = createApolloTestWrapper();
    const tree = (
      <Wrapper>
        <CheckoutProvider>
          <CheckoutPaymentSelection />
        </CheckoutProvider>
      </Wrapper>
    );
    const { rerender } = render(tree);

    await user.click(await screen.findByTestId('payment-method-card'));
    expect(
      screen.getByRole('checkbox', { name: 'บันทึกไว้ใช้ครั้งถัดไป และตั้งเป็นค่าเริ่มต้น' }),
    ).toBeInTheDocument();

    paymentMethodsLoading = true;
    rerender(tree);

    expect(
      screen.getByRole('checkbox', { name: 'บันทึกไว้ใช้ครั้งถัดไป และตั้งเป็นค่าเริ่มต้น' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'ตั้งเป็นค่าเริ่มต้น' })).not.toBeInTheDocument();
  });

  it('hides save-for-next-time when the shopper is a guest', async () => {
    const user = userEvent.setup();
    vi.mocked(useAuth).mockReturnValue({
      customer: null,
      isAuthenticated: false,
      isLoading: false,
      pendingDeletion: false,
      sendOtp: vi.fn(),
      verifyOtp: vi.fn(),
      reactivateAccount: vi.fn(),
      logout: vi.fn(),
    });
    vi.mocked(usePaymentMethods).mockReturnValue({
      paymentMethods: [],
      loading: false,
      error: undefined,
      refetch: vi.fn(),
      addPaymentMethod: vi.fn(),
      deletePaymentMethod: vi.fn(),
      setDefaultPaymentMethod: vi.fn(),
    });

    renderSelection();
    await user.click(await screen.findByTestId('payment-method-card'));

    expect(
      screen.queryByRole('checkbox', { name: 'บันทึกไว้ใช้ครั้งถัดไป และตั้งเป็นค่าเริ่มต้น' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'ตั้งเป็นค่าเริ่มต้น' })).not.toBeInTheDocument();
  });
});
