import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AddCreditCardPage from './page';
import { ERROR_CODES } from '@/lib/errors/errorCodes';
import { ERROR_MESSAGES } from '@/lib/errors/errorMessages';
import { usePaymentMethods } from '@/lib/hooks/usePaymentMethods';
import { samplePaymentMethod } from '@/test/mocks/fixtures/account';

const mockPush = vi.fn();
const mockAddPaymentMethod = vi.fn();

vi.mock('@/lib/hooks/usePaymentMethods', () => ({
  usePaymentMethods: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  usePathname: () => '/user/credit/add',
  useRouter: () => ({ prefetch: vi.fn(), push: mockPush }),
}));

vi.mock('@/lib/payment/cardTransport', () => ({
  encryptCardTransportPayload: vi.fn(),
}));

const mockedUsePaymentMethods = vi.mocked(usePaymentMethods);

describe('AddCreditCardPage duplicate card (ACC-SAVECARD-20)', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockAddPaymentMethod.mockReset();
    mockedUsePaymentMethods.mockReturnValue({
      paymentMethods: [
        {
          ...samplePaymentMethod,
          id: 'pm-4111',
          lastFour: '1111',
          brand: 'visa',
          expiryMonth: 12,
          expiryYear: 2030,
        },
      ],
      loading: false,
      addPaymentMethod: mockAddPaymentMethod,
    } as unknown as ReturnType<typeof usePaymentMethods>);
  });

  it('shows a message and stays on the form when the same card is saved again', async () => {
    const user = userEvent.setup();
    render(<AddCreditCardPage />);

    await user.type(screen.getByTestId('card-number-input'), '4111111111111111');
    await user.type(screen.getByTestId('card-name-input'), 'TEST USER');
    await user.type(screen.getByTestId('card-expiry-input'), '1230');
    await user.click(screen.getByRole('button', { name: 'บันทึกบัตร' }));

    expect(
      await screen.findByText(ERROR_MESSAGES[ERROR_CODES.PAYMENT_METHOD_ALREADY_EXISTS]),
    ).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
    expect(mockAddPaymentMethod).not.toHaveBeenCalled();
  });
});

function fieldOf(testId: string): HTMLElement {
  const input = screen.getByTestId(testId);
  const field = input.parentElement?.parentElement;
  if (!field) {
    throw new Error(`Missing field wrapper for ${testId}`);
  }
  return field;
}

describe('AddCreditCardPage empty submit (ACC-SAVECARD-03)', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockAddPaymentMethod.mockReset();
    mockedUsePaymentMethods.mockReturnValue({
      paymentMethods: [],
      loading: false,
      addPaymentMethod: mockAddPaymentMethod,
    } as unknown as ReturnType<typeof usePaymentMethods>);
  });

  it('shows a required message under each empty field', async () => {
    const user = userEvent.setup();
    render(<AddCreditCardPage />);

    await user.click(screen.getByRole('button', { name: 'บันทึกบัตร' }));

    expect(fieldOf('card-number-input')).toHaveTextContent('กรุณากรอกหมายเลขบัตร');
    expect(fieldOf('card-name-input')).toHaveTextContent('กรุณากรอกชื่อบนบัตร');
    expect(fieldOf('card-expiry-input')).toHaveTextContent('กรุณากรอกวันหมดอายุ');
    expect(fieldOf('card-expiry-input')).not.toHaveTextContent('กรุณากรอกหมายเลขบัตร');
    expect(mockAddPaymentMethod).not.toHaveBeenCalled();
  });

  it('shows an invalid month under the expiry field before the year is entered', async () => {
    const user = userEvent.setup();
    render(<AddCreditCardPage />);

    await user.type(screen.getByTestId('card-expiry-input'), '13');

    expect(fieldOf('card-expiry-input')).toHaveTextContent('กรุณากรอกวันหมดอายุให้ถูกต้อง (MM/YY)');
  });
});
