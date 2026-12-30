import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  Payment3dsAutoRedirect,
  clearPayment3dsAutoRedirect,
  markPayment3dsAutoRedirect,
  resetPayment3dsAutoRedirectMemory,
  threeDSAutoRedirectStorageKey,
} from './Payment3dsAutoRedirect';

const PAYMENT_ID = 'pay-111';
const AUTHORIZE_URI = 'https://pay.omise.co/offsites/ofsp_test/pay';
const OTHER_URI = 'https://pay.omise.co/offsites/ofsp_test/pay-other';

function cookieValue(): string | undefined {
  return document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('sopet_3ds='));
}

describe('Payment3dsAutoRedirect', () => {
  const navigate = vi.fn();

  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
    localStorage.clear();
    resetPayment3dsAutoRedirectMemory();
    document.cookie = 'sopet_3ds=; Path=/; Max-Age=0';
    navigate.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
    localStorage.clear();
    resetPayment3dsAutoRedirectMemory();
    document.cookie = 'sopet_3ds=; Path=/; Max-Age=0';
  });

  it('first effect with authorizeUri redirects once and writes key before navigate', () => {
    navigate.mockImplementation(() => {
      // Roundtrip: value written before navigate must equal authorizeUri compared on return
      expect(sessionStorage.getItem(threeDSAutoRedirectStorageKey(PAYMENT_ID))).toBe(AUTHORIZE_URI);
    });

    render(
      <Payment3dsAutoRedirect
        paymentId={PAYMENT_ID}
        status="pending"
        authorizeUri={AUTHORIZE_URI}
        navigate={navigate}
      />,
    );

    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(AUTHORIZE_URI);
    expect(sessionStorage.getItem(threeDSAutoRedirectStorageKey(PAYMENT_ID))).toBe(AUTHORIZE_URI);
    expect(localStorage.getItem(threeDSAutoRedirectStorageKey(PAYMENT_ID))).toBe(AUTHORIZE_URI);
  });

  it('cookie mark without sessionStorage does not redirect again (iss-0101)', () => {
    sessionStorage.clear();
    document.cookie = 'sopet_3ds=; Path=/; Max-Age=0';
    render(
      <Payment3dsAutoRedirect
        paymentId={PAYMENT_ID}
        status="pending"
        authorizeUri={AUTHORIZE_URI}
        navigate={navigate}
      />,
    );
    expect(navigate).toHaveBeenCalledTimes(1);
    const mark = document.cookie
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith('sopet_3ds='));
    expect(mark).toBeTruthy();

    navigate.mockReset();
    sessionStorage.clear();
    localStorage.clear();
    resetPayment3dsAutoRedirectMemory();

    render(
      <Payment3dsAutoRedirect
        paymentId={PAYMENT_ID}
        status="pending"
        authorizeUri={AUTHORIZE_URI}
        navigate={navigate}
      />,
    );
    expect(navigate).not.toHaveBeenCalled();
    document.cookie = 'sopet_3ds=; Path=/; Max-Age=0';
  });

  it('localStorage mark without sessionStorage or cookie does not redirect again (iss-0101)', () => {
    render(
      <Payment3dsAutoRedirect
        paymentId={PAYMENT_ID}
        status="pending"
        authorizeUri={AUTHORIZE_URI}
        navigate={navigate}
      />,
    );
    expect(navigate).toHaveBeenCalledTimes(1);

    navigate.mockReset();
    sessionStorage.clear();
    resetPayment3dsAutoRedirectMemory();
    document.cookie = 'sopet_3ds=; Path=/; Max-Age=0';
    expect(localStorage.getItem(threeDSAutoRedirectStorageKey(PAYMENT_ID))).toBe(AUTHORIZE_URI);

    render(
      <Payment3dsAutoRedirect
        paymentId={PAYMENT_ID}
        status="pending"
        authorizeUri={AUTHORIZE_URI}
        navigate={navigate}
      />,
    );
    expect(navigate).not.toHaveBeenCalled();
  });

  it('does not auto-redirect from inside an iframe (iss-0101)', () => {
    const frameWindow = window;
    vi.spyOn(frameWindow, 'top', 'get').mockReturnValue({} as Window);
    render(
      <Payment3dsAutoRedirect
        paymentId={PAYMENT_ID}
        status="pending"
        authorizeUri={AUTHORIZE_URI}
        navigate={navigate}
      />,
    );
    expect(navigate).not.toHaveBeenCalled();
  });

  it('pre-seeded same URI does not redirect (same-value / AC-012)', () => {
    sessionStorage.setItem(threeDSAutoRedirectStorageKey(PAYMENT_ID), AUTHORIZE_URI);

    render(
      <Payment3dsAutoRedirect
        paymentId={PAYMENT_ID}
        status="pending"
        authorizeUri={AUTHORIZE_URI}
        navigate={navigate}
      />,
    );

    expect(navigate).not.toHaveBeenCalled();
  });

  it('null or empty authorizeUri does not force redirect (empty input)', () => {
    const { rerender } = render(
      <Payment3dsAutoRedirect
        paymentId={PAYMENT_ID}
        status="pending"
        authorizeUri={null}
        navigate={navigate}
      />,
    );
    expect(navigate).not.toHaveBeenCalled();

    rerender(
      <Payment3dsAutoRedirect
        paymentId={PAYMENT_ID}
        status="pending"
        authorizeUri=""
        navigate={navigate}
      />,
    );
    expect(navigate).not.toHaveBeenCalled();
  });

  it('sessionStorage unavailable uses in-memory fallback and skips on remount (unavailable boundary)', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('sessionStorage unavailable');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('sessionStorage unavailable');
    });

    const { unmount } = render(
      <Payment3dsAutoRedirect
        paymentId={PAYMENT_ID}
        status="pending"
        authorizeUri={AUTHORIZE_URI}
        navigate={navigate}
      />,
    );

    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(AUTHORIZE_URI);

    unmount();
    navigate.mockReset();

    render(
      <Payment3dsAutoRedirect
        paymentId={PAYMENT_ID}
        status="pending"
        authorizeUri={AUTHORIZE_URI}
        navigate={navigate}
      />,
    );

    expect(navigate).not.toHaveBeenCalled();
  });

  it('new paymentId uses a distinct key and can auto-redirect again', () => {
    sessionStorage.setItem(threeDSAutoRedirectStorageKey(PAYMENT_ID), AUTHORIZE_URI);
    const newPaymentId = 'pay-222';

    render(
      <Payment3dsAutoRedirect
        paymentId={newPaymentId}
        status="pending"
        authorizeUri={AUTHORIZE_URI}
        navigate={navigate}
      />,
    );

    expect(navigate).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(threeDSAutoRedirectStorageKey(newPaymentId))).toBe(AUTHORIZE_URI);
    expect(sessionStorage.getItem(threeDSAutoRedirectStorageKey(PAYMENT_ID))).toBe(AUTHORIZE_URI);
  });

  it('does not replay 3DS when authorizeUri changes on the same paymentId (iss-0101)', () => {
    sessionStorage.setItem(threeDSAutoRedirectStorageKey(PAYMENT_ID), AUTHORIZE_URI);

    render(
      <Payment3dsAutoRedirect
        paymentId={PAYMENT_ID}
        status="pending"
        authorizeUri={OTHER_URI}
        navigate={navigate}
      />,
    );

    expect(navigate).not.toHaveBeenCalled();
  });

  it('markPayment3dsAutoRedirect writes localStorage so a later remount skips (iss-0101)', () => {
    markPayment3dsAutoRedirect(PAYMENT_ID, AUTHORIZE_URI);
    sessionStorage.clear();
    resetPayment3dsAutoRedirectMemory();
    document.cookie = 'sopet_3ds=; Path=/; Max-Age=0';

    render(
      <Payment3dsAutoRedirect
        paymentId={PAYMENT_ID}
        status="pending"
        authorizeUri={AUTHORIZE_URI}
        navigate={navigate}
      />,
    );

    expect(navigate).not.toHaveBeenCalled();
  });

  it('clearPayment3dsAutoRedirect drops localStorage so a new attempt can redirect', () => {
    markPayment3dsAutoRedirect(PAYMENT_ID, AUTHORIZE_URI);
    clearPayment3dsAutoRedirect(PAYMENT_ID);
    expect(localStorage.getItem(threeDSAutoRedirectStorageKey(PAYMENT_ID))).toBeNull();
    expect(sessionStorage.getItem(threeDSAutoRedirectStorageKey(PAYMENT_ID))).toBeNull();
    expect(cookieValue()).toBeUndefined();

    render(
      <Payment3dsAutoRedirect
        paymentId={PAYMENT_ID}
        status="pending"
        authorizeUri={AUTHORIZE_URI}
        navigate={navigate}
      />,
    );

    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it('writes SameSite=None cookie on https so ACS POST return still sends the mark (iss-0101)', () => {
    vi.spyOn(window, 'location', 'get').mockReturnValue({
      ...window.location,
      protocol: 'https:',
    } as Location);

    const cookieSpy = vi.spyOn(document, 'cookie', 'set');
    markPayment3dsAutoRedirect(PAYMENT_ID, AUTHORIZE_URI);

    expect(cookieSpy).toHaveBeenCalled();
    const assigned = cookieSpy.mock.calls.map((call) => String(call[0])).join(';');
    expect(assigned).toMatch(/SameSite=None/i);
    expect(assigned).toMatch(/Secure/i);
  });

  it('does not redirect when status is not pending', () => {
    render(
      <Payment3dsAutoRedirect
        paymentId={PAYMENT_ID}
        status="paid"
        authorizeUri={AUTHORIZE_URI}
        navigate={navigate}
      />,
    );

    expect(navigate).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(threeDSAutoRedirectStorageKey(PAYMENT_ID))).toBeNull();
  });

  it('does not navigate or write gate for disallowed authorizeUri hosts', () => {
    const evilUri = 'https://evil.example/phish';

    render(
      <Payment3dsAutoRedirect
        paymentId={PAYMENT_ID}
        status="pending"
        authorizeUri={evilUri}
        navigate={navigate}
      />,
    );

    expect(navigate).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(threeDSAutoRedirectStorageKey(PAYMENT_ID))).toBeNull();
  });

  it('does not navigate for javascript: authorizeUri', () => {
    render(
      <Payment3dsAutoRedirect
        paymentId={PAYMENT_ID}
        status="pending"
        authorizeUri="javascript:alert(1)"
        navigate={navigate}
      />,
    );

    expect(navigate).not.toHaveBeenCalled();
  });
});
