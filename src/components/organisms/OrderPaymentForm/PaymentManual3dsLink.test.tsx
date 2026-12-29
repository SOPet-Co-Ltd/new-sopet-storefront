import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { threeDSAutoRedirectStorageKey } from './Payment3dsAutoRedirect';
import { PaymentManual3dsLink } from './PaymentManual3dsLink';

const ALLOWED_URI = 'https://pay.omise.co/offsites/ofsp_test/pay';
const BLOCKED_URI = 'https://evil.example/phish';

describe('PaymentManual3dsLink', () => {
  it('renders allowlisted Omise URI on links and pay button (same tab)', () => {
    render(<PaymentManual3dsLink authorizeUri={ALLOWED_URI} />);

    const links = screen.getAllByRole('link');
    expect(links.every((el) => el.getAttribute('href') === ALLOWED_URI)).toBe(true);
    expect(links.every((el) => el.getAttribute('target') === null)).toBe(true);
    expect(screen.getByRole('button', { name: 'ไปชำระเงิน' })).toBeInTheDocument();
  });

  it('shows retry copy without href when URI is not allowlisted', () => {
    render(<PaymentManual3dsLink authorizeUri={BLOCKED_URI} />);

    expect(screen.getByRole('status')).toHaveTextContent(
      'ไม่สามารถเปิดลิงก์ยืนยันการชำระเงินได้อย่างปลอดภัย',
    );
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('button', { name: 'ไปชำระเงิน' })).toBeNull();
  });

  it('secondary variant omits href for blocked URI', () => {
    render(<PaymentManual3dsLink authorizeUri={BLOCKED_URI} variant="secondary" />);

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('secondary variant links allowlisted URI in same tab', () => {
    render(<PaymentManual3dsLink authorizeUri={ALLOWED_URI} variant="secondary" />);

    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', ALLOWED_URI);
    expect(link.getAttribute('target')).toBeNull();
  });

  it('compact variant renders same-tab pay button only', () => {
    render(<PaymentManual3dsLink authorizeUri={ALLOWED_URI} variant="compact" />);

    expect(screen.getByRole('button', { name: 'ไปชำระเงิน' })).toBeInTheDocument();
    expect(screen.queryByRole('link')).toBeNull();
  });
});

describe('PaymentManual3dsLink 3DS gate', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    document.cookie = 'sopet_3ds=; Path=/; Max-Age=0';
  });

  afterEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    document.cookie = 'sopet_3ds=; Path=/; Max-Age=0';
    vi.unstubAllGlobals();
  });

  it('compact pay button writes localStorage before navigating (iss-0101)', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('location', { href: 'https://shop.example/payment/pay-1' });

    render(<PaymentManual3dsLink authorizeUri={ALLOWED_URI} paymentId="pay-1" variant="compact" />);

    await user.click(screen.getByRole('button', { name: 'ไปชำระเงิน' }));

    expect(localStorage.getItem(threeDSAutoRedirectStorageKey('pay-1'))).toBe(ALLOWED_URI);
    expect(sessionStorage.getItem(threeDSAutoRedirectStorageKey('pay-1'))).toBe(ALLOWED_URI);
  });
});
