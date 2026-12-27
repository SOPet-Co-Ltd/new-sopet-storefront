import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { graphql, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import OrderTrackingPage from './page';
import { ORDER_STATUS_LABELS } from '@/lib/constants/orderStatus';
import { formatThaiDateTime } from '@/lib/datetime/formatThaiDatetime';
import { createApolloTestWrapper } from '@/test/createApolloTestWrapper';
import {
  ORDER_TRACKING_SEED_NUMBER,
  sampleOrderTracking,
} from '@/test/mocks/fixtures/order-tracking';
import { sampleSavedAddress } from '@/test/mocks/fixtures/checkout';
import { server } from '@/test/mocks/server';

const VERIFY_ERROR_TEXT =
  'ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบเลขคำสั่งซื้อและเลขท้าย 4 ตัวของเบอร์โทรศัพท์อีกครั้ง';

const FORBIDDEN_PII_STRINGS = [
  sampleSavedAddress.fullName,
  sampleSavedAddress.phone,
  sampleSavedAddress.addressLine1,
  'user@example.com',
] as const;

const FORBIDDEN_CTA_LABELS = ['ชำระเงิน', 'ยืนยันได้รับสินค้าแล้ว', 'เขียนรีวิว'] as const;

const { mockUseParams } = vi.hoisted(() => ({
  mockUseParams: vi.fn(() => ({ orderNumber: ORDER_TRACKING_SEED_NUMBER })),
}));

vi.mock('next/navigation', () => ({
  useParams: () => mockUseParams(),
  usePathname: () => `/track/${ORDER_TRACKING_SEED_NUMBER}`,
  useRouter: () => ({ prefetch: vi.fn() }),
}));

vi.mock('next/image', () => ({
  default: ({ src, alt, ...props }: { src: string; alt: string; [key: string]: unknown }) => (
    <img src={src} alt={alt} {...props} />
  ),
}));

const createWrapper = createApolloTestWrapper;

function renderTrackPage(orderNumber: string) {
  mockUseParams.mockReturnValue({ orderNumber });
  return render(<OrderTrackingPage />, { wrapper: createWrapper() });
}

async function submitPhoneLast4(user: ReturnType<typeof userEvent.setup>, digits: string) {
  const firstInput = screen.getByTestId('order-tracking-phone-digit-1');
  await user.click(firstInput);
  await user.paste(digits);
  await user.click(screen.getByRole('button', { name: 'ยืนยันและติดตามคำสั่งซื้อ' }));
}

function assertNoPiiOrAuthenticatedCtas() {
  for (const pii of FORBIDDEN_PII_STRINGS) {
    expect(screen.queryByText(pii)).not.toBeInTheDocument();
  }

  for (const label of FORBIDDEN_CTA_LABELS) {
    expect(screen.queryByRole('button', { name: label })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: label })).not.toBeInTheDocument();
  }
}

beforeEach(() => {
  mockUseParams.mockReturnValue({ orderNumber: ORDER_TRACKING_SEED_NUMBER });
});

describe('Order tracking page fixture-e2e', () => {
  it('verifies phone last 4 digits then renders success content without PII or authenticated CTAs', async () => {
    const user = userEvent.setup();

    server.use(
      graphql.query('OrderTracking', ({ variables }) => {
        expect(variables).toEqual({
          orderNumber: ORDER_TRACKING_SEED_NUMBER,
          phoneLast4: '5678',
        });
        return HttpResponse.json({
          data: { orderTracking: sampleOrderTracking },
        });
      }),
    );

    const view = renderTrackPage(ORDER_TRACKING_SEED_NUMBER);

    expect(screen.getByTestId('order-tracking-verify-form')).toBeInTheDocument();
    await submitPhoneLast4(user, '5678');

    await waitFor(() => {
      expect(screen.getByTestId('order-tracking-success')).toBeInTheDocument();
    });

    expect(screen.getByText(ORDER_TRACKING_SEED_NUMBER)).toBeInTheDocument();
    expect(screen.getByText(ORDER_STATUS_LABELS.paid)).toBeInTheDocument();
    expect(screen.getByText(formatThaiDateTime(sampleOrderTracking.createdAt))).toBeInTheDocument();
    expect(screen.getByText('Premium Dog Food 5kg')).toBeInTheDocument();
    expect(screen.getByTestId('product-thumbnail-image')).toHaveAttribute(
      'src',
      sampleOrderTracking.items[0].productImageUrl!,
    );
    expect(screen.getByText('จำนวน 1 × ฿500')).toBeInTheDocument();
    expect(screen.getByText('จัดส่งมาตรฐาน')).toBeInTheDocument();
    expect(screen.getByTestId('order-confirmation-total')).toHaveTextContent('฿540');
    expect(screen.getByText('ติดตามพัสดุ')).toBeInTheDocument();

    const trackingLink = screen.getByRole('link', { name: 'เปิดลิงก์ติดตามพัสดุ' });
    expect(trackingLink).toHaveAttribute('href', sampleOrderTracking.items[0].trackingUrl);
    expect(trackingLink.getAttribute('rel')).toMatch(/noopener/);
    expect(trackingLink.getAttribute('rel')).toMatch(/noreferrer/);

    assertNoPiiOrAuthenticatedCtas();
    expect(screen.queryByText('รายละเอียดคำสั่งซื้อ')).not.toBeInTheDocument();

    // Re-entering / remounting always asks for verification again
    view.unmount();
    renderTrackPage(ORDER_TRACKING_SEED_NUMBER);
    expect(screen.getByTestId('order-tracking-verify-form')).toBeInTheDocument();
    expect(screen.queryByTestId('order-tracking-success')).not.toBeInTheDocument();
  });

  it('shows identical inline error for unknown order and wrong phone digits and allows retry', async () => {
    const user = userEvent.setup();

    server.use(
      graphql.query('OrderTracking', ({ variables }) => {
        if (
          variables.phoneLast4 === '5678' &&
          variables.orderNumber === ORDER_TRACKING_SEED_NUMBER
        ) {
          return HttpResponse.json({
            data: { orderTracking: sampleOrderTracking },
          });
        }
        return HttpResponse.json({
          errors: [
            {
              message: 'Order not found',
              extensions: { code: 'ORDER_NOT_FOUND' },
            },
          ],
        });
      }),
    );

    renderTrackPage(ORDER_TRACKING_SEED_NUMBER);

    await submitPhoneLast4(user, '0000');

    await waitFor(() => {
      expect(screen.getByTestId('order-tracking-verify-error')).toHaveTextContent(
        VERIFY_ERROR_TEXT,
      );
    });

    await submitPhoneLast4(user, '5678');

    await waitFor(() => {
      expect(screen.getByTestId('order-tracking-success')).toBeInTheDocument();
    });
  });

  it('refetches on retry after network error and shows success content', async () => {
    const user = userEvent.setup();
    let callCount = 0;

    server.use(
      graphql.query('OrderTracking', () => {
        callCount += 1;

        if (callCount === 1) {
          return HttpResponse.error();
        }

        return HttpResponse.json({
          data: { orderTracking: sampleOrderTracking },
        });
      }),
    );

    renderTrackPage(ORDER_TRACKING_SEED_NUMBER);

    await submitPhoneLast4(user, '5678');

    await waitFor(() => {
      expect(screen.getByTestId('order-tracking-error')).toBeInTheDocument();
    });

    expect(
      screen.getByRole('heading', { level: 1, name: 'ไม่สามารถโหลดข้อมูลได้' }),
    ).toBeInTheDocument();
    expect(screen.getByText('เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองอีกครั้ง')).toBeInTheDocument();
    expect(screen.queryByText('Premium Dog Food 5kg')).not.toBeInTheDocument();
    expect(screen.queryByText(ORDER_TRACKING_SEED_NUMBER)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'ลองอีกครั้ง' }));

    await waitFor(() => {
      expect(screen.getByTestId('order-tracking-success')).toBeInTheDocument();
    });

    expect(callCount).toBe(2);
    expect(screen.getByText(ORDER_TRACKING_SEED_NUMBER)).toBeInTheDocument();
    expect(screen.queryByTestId('order-tracking-error')).not.toBeInTheDocument();
  });
});
