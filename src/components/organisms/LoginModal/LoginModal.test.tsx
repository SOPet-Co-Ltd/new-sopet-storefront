import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { graphql, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ERROR_CODES } from '@/lib/errors/errorCodes';
import { ERROR_MESSAGES } from '@/lib/errors/errorMessages';
import { LoginModalProvider, useLoginModal } from '@/lib/providers/LoginModalProvider';
import { createApolloTestWrapper } from '@/test/createApolloTestWrapper';
import { server } from '@/test/mocks/server';

const push = vi.fn();
const sendOtp = vi.fn().mockResolvedValue({ message: 'ok', referenceCode: '526547' });

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
}));

vi.mock('next/image', () => ({
  default: ({ src, alt, unoptimized }: { src: string; alt: string; unoptimized?: boolean }) => (
    // eslint-disable-next-line @next/next/no-img-element -- test mock
    <img src={src} alt={alt} data-unoptimized={unoptimized ? 'true' : 'false'} />
  ),
}));

vi.mock('@/lib/hooks/useAuth', () => ({
  useAuth: () => ({
    customer: null,
    isAuthenticated: false,
    isLoading: false,
    pendingDeletion: false,
    sendOtp,
    verifyOtp: vi.fn(),
    changeCustomerPhone: vi.fn(),
    reactivateAccount: vi.fn(),
    logout: vi.fn(),
  }),
}));

vi.mock('@/lib/auth/otpPhone', () => ({
  storeOtpPhone: vi.fn(),
}));

import { storeOtpPhone } from '@/lib/auth/otpPhone';

const ApolloWrapper = createApolloTestWrapper();

function OpenButton() {
  const { openLoginModal } = useLoginModal();
  return (
    <button type="button" onClick={() => openLoginModal()}>
      open
    </button>
  );
}

function renderModal(ui?: React.ReactNode) {
  return render(
    <ApolloWrapper>
      <LoginModalProvider>{ui ?? <OpenButton />}</LoginModalProvider>
    </ApolloWrapper>,
  );
}

describe('LoginModal', () => {
  beforeEach(() => {
    push.mockClear();
    sendOtp.mockReset();
    sendOtp.mockResolvedValue({ message: 'ok', referenceCode: '526547' });
    vi.mocked(storeOtpPhone).mockClear();
    sessionStorage.clear();
    server.use(
      graphql.query('LoginPageImages', () =>
        HttpResponse.json({
          data: {
            loginPageImages: {
              desktopImageUrl: null,
              mobileImageUrl: null,
              altText: null,
            },
          },
        }),
      ),
    );
  });

  it('opens and closes', async () => {
    const user = userEvent.setup();
    renderModal();

    expect(screen.queryByTestId('login-modal')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'open' }));
    expect(await screen.findByTestId('login-modal')).toBeInTheDocument();
    expect(screen.getByText('ยินดีต้อนรับสู่ Sopet')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'ปิด' }));
    await waitFor(() => {
      expect(screen.queryByTestId('login-modal')).not.toBeInTheDocument();
    });
  });

  it('shows validation error for invalid phone', async () => {
    const user = userEvent.setup();
    renderModal();
    await user.click(screen.getByRole('button', { name: 'open' }));

    await user.click(screen.getByRole('button', { name: 'ดำเนินการต่อ' }));
    expect(await screen.findByText('กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง')).toBeInTheDocument();
    expect(sendOtp).not.toHaveBeenCalled();
  });

  it('shows connection message when sendOtp fails offline', async () => {
    const user = userEvent.setup();
    sendOtp.mockRejectedValue(new TypeError('Failed to fetch'));

    renderModal();
    await user.click(screen.getByRole('button', { name: 'open' }));

    await user.type(screen.getByLabelText('เบอร์โทรศัพท์'), '0812345678');
    await user.click(screen.getByRole('button', { name: 'ดำเนินการต่อ' }));

    await waitFor(() => {
      expect(screen.getByText(ERROR_MESSAGES[ERROR_CODES.NETWORK_ERROR])).toBeInTheDocument();
    });

    expect(screen.queryByText(/UNKNOWN_ERROR/)).not.toBeInTheDocument();
    expect(push).not.toHaveBeenCalledWith('/login/otp');
    expect(storeOtpPhone).not.toHaveBeenCalled();
  });

  it('sends OTP and navigates to /login/otp on success', async () => {
    const user = userEvent.setup();
    renderModal();
    await user.click(screen.getByRole('button', { name: 'open' }));

    await user.type(screen.getByLabelText('เบอร์โทรศัพท์'), '0812345678');
    await user.click(screen.getByRole('button', { name: 'ดำเนินการต่อ' }));

    await waitFor(() => {
      expect(sendOtp).toHaveBeenCalledWith('0812345678');
      expect(storeOtpPhone).toHaveBeenCalledWith('0812345678', '526547');
      expect(push).toHaveBeenCalledWith('/login/otp');
    });
  });

  it('loads the login image from its original URL', async () => {
    const user = userEvent.setup();
    server.use(
      graphql.query('LoginPageImages', () =>
        HttpResponse.json({
          data: {
            loginPageImages: {
              desktopImageUrl: 'https://cdn.sopet.org/login-images/desktop.webp',
              mobileImageUrl: 'https://cdn.sopet.org/login-images/mobile.webp',
              altText: 'SOPet login art',
            },
          },
        }),
      ),
    );

    renderModal();
    await user.click(screen.getByRole('button', { name: 'open' }));

    const images = await screen.findAllByRole('img', { name: 'SOPet login art' });
    expect(images.map((image) => image.getAttribute('src')).sort()).toEqual([
      'https://cdn.sopet.org/login-images/desktop.webp',
      'https://cdn.sopet.org/login-images/mobile.webp',
    ]);
    for (const image of images) {
      expect(image).toHaveAttribute('data-unoptimized', 'true');
    }
  });

  it('shows image fallback when no login images', async () => {
    const user = userEvent.setup();
    renderModal();
    await user.click(screen.getByRole('button', { name: 'open' }));

    expect(await screen.findByTestId('login-modal')).toBeInTheDocument();
    expect(screen.getAllByTestId('login-modal-image-fallback').length).toBeGreaterThan(0);
  });
});
