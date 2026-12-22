import Link from 'next/link';
import { ProductThumbnail } from '@/components/molecules/ProductThumbnail/ProductThumbnail';
import { buildProductHref } from '@/lib/routing/productRoutes';
import { AccountStatusBadge } from '@/components/molecules/account/AccountStatusBadge';
import { labelFulfillmentStatus } from '@/lib/constants/fulfillmentStatus';
import {
  HOLD_FULFILLMENT_STATUS,
  STORE_SUSPENSION_HOLD_COPY,
} from '@/lib/constants/storeSuspensionHoldCopy';
import { formatThaiDateTime } from '@/lib/datetime/formatThaiDatetime';
import { formatOrderVariantOptions } from '@/lib/order/formatOrderVariantOptions';
import { cn } from '@/lib/utils';

/** Fields required to render summary — satisfied by OrderType and OrderTrackingType subsets */
export type OrderSummaryDisplayOrder = {
  orderNumber: string;
  createdAt: string;
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  promotionUsages?: Array<{
    code: string;
    name: string;
    discountAmount: number;
  }> | null;
  total: number;
  items: Array<{
    /** Unique line-item id when available (order detail); omit for guest tracking snapshots */
    id?: string | null;
    productName: string;
    productImageUrl?: string | null;
    productId?: string | null;
    quantity: number;
    unitPrice: number;
    subtotal: number;
    fulfillmentStatus?: string | null;
    /** Snapshot JSON string or parsed map; omit display when empty */
    variantOptions?: string | Record<string, string> | null;
  }>;
  storeShippings: Array<{
    storeId: string;
    optionName: string;
    shippingFee: number;
  }>;
  shippingAddress?: {
    fullName: string;
    phone: string;
    addressLine1: string;
    addressLine2?: string | null;
    tumbon?: string | null;
    amphoe: string;
    province: string;
    postalCode: string;
  } | null;
};

type OrderSummaryDisplayItem = OrderSummaryDisplayOrder['items'][number];

function formatPrice(amount: number): string {
  return `฿${amount.toLocaleString('th-TH')}`;
}

function formatShippingAddress(
  address: NonNullable<OrderSummaryDisplayOrder['shippingAddress']>,
): string {
  return [
    address.addressLine1,
    address.addressLine2,
    address.tumbon,
    address.amphoe,
    address.province,
    address.postalCode,
  ]
    .filter((part) => Boolean(part && part.trim()))
    .join(' ');
}

type OrderConfirmationSummaryProps = {
  order: OrderSummaryDisplayOrder;
  /** When true, omit duplicate header (order number/date shown in status header) */
  hideHeader?: boolean;
  className?: string;
};

function OrderConfirmationItemRow({ item }: { item: OrderSummaryDisplayItem }) {
  const productHref = item.productId ? buildProductHref({ id: item.productId }) : null;
  const variantOptionsLabel = formatOrderVariantOptions(item.variantOptions);
  const isHeld = item.fulfillmentStatus === HOLD_FULFILLMENT_STATUS;
  const rowClassName =
    'flex items-start justify-between gap-4 border-b border-sop-neutral-grayalpha-100 pb-4 last:border-b-0 last:pb-0';

  const content = (
    <>
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <ProductThumbnail alt={item.productName} imageUrl={item.productImageUrl} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="sop-body-sm-medium text-sop-neutral-gray-200">{item.productName}</p>
          {variantOptionsLabel ? (
            <p
              className="sop-body-xs-regular text-sop-neutral-gray-400"
              data-testid="order-item-variant-options"
            >
              {variantOptionsLabel}
            </p>
          ) : null}
          <p className="sop-body-xs-regular text-sop-neutral-gray-400">
            จำนวน {item.quantity} × {formatPrice(item.unitPrice)}
          </p>
          {isHeld ? (
            <div className="mt-2 space-y-1" data-testid="order-item-hold-chip">
              <AccountStatusBadge variant="warning">
                {labelFulfillmentStatus(HOLD_FULFILLMENT_STATUS)}
              </AccountStatusBadge>
              <p className="sop-body-xs-regular text-sop-system-warning-500">
                {STORE_SUSPENSION_HOLD_COPY.holdItemHint}
              </p>
            </div>
          ) : null}
        </div>
      </div>
      <p className="sop-body-sm-medium text-sop-neutral-gray-200">{formatPrice(item.subtotal)}</p>
    </>
  );

  if (!productHref) {
    return (
      <div className={rowClassName} data-testid="order-confirmation-item">
        {content}
      </div>
    );
  }

  return (
    <Link
      href={productHref}
      className={cn(
        rowClassName,
        '-mx-2 rounded-sop-8px px-2 transition-colors hover:bg-sop-primary-50',
      )}
      data-testid="order-confirmation-item"
    >
      {content}
    </Link>
  );
}

export function OrderConfirmationSummary({
  order,
  hideHeader = false,
  className,
}: OrderConfirmationSummaryProps) {
  return (
    <div
      className={cn(
        'w-full rounded-sop-24px border border-sop-neutral-grayalpha-200 bg-sop-base-white p-6 shadow-sm md:p-8',
        className,
      )}
      data-testid="order-confirmation-summary"
    >
      {hideHeader ? null : (
        <div className="mb-6 flex flex-col gap-2 border-b border-sop-neutral-grayalpha-200 pb-4">
          <h2 className="sop-body-lg-medium text-sop-neutral-gray-200">รายละเอียดคำสั่งซื้อ</h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <p className="sop-body-sm-regular text-sop-neutral-gray-300">
              เลขที่คำสั่งซื้อ:{' '}
              <span className="sop-body-sm-medium text-sop-secondary-500">{order.orderNumber}</span>
            </p>
            <p className="sop-body-sm-regular text-sop-neutral-gray-300">
              วันที่สั่งซื้อ: {formatThaiDateTime(order.createdAt)}
            </p>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {order.items.map((item, index) => (
          <OrderConfirmationItemRow
            key={item.id ?? `${item.productId ?? item.productName}-${index}`}
            item={item}
          />
        ))}
      </div>

      {order.shippingAddress ? (
        <div
          className="mt-6 space-y-1 border-t border-sop-neutral-grayalpha-200 pt-4"
          data-testid="order-shipping-address"
        >
          <p className="sop-body-sm-medium text-sop-neutral-gray-200">ที่อยู่จัดส่ง</p>
          <p className="sop-body-sm-medium text-sop-neutral-gray-200">
            {order.shippingAddress.fullName}
          </p>
          <p className="sop-body-sm-regular text-sop-neutral-gray-300">
            {order.shippingAddress.phone}
          </p>
          <p className="sop-body-sm-regular text-sop-neutral-gray-300">
            {formatShippingAddress(order.shippingAddress)}
          </p>
        </div>
      ) : null}

      {order.storeShippings.length > 0 ? (
        <div className="mt-6 space-y-2 border-t border-sop-neutral-grayalpha-200 pt-4">
          <p className="sop-body-sm-medium text-sop-neutral-gray-200">การจัดส่ง</p>
          {order.storeShippings.map((shipping) => (
            <div
              key={shipping.storeId}
              className="flex justify-between sop-body-sm-regular text-sop-neutral-gray-300"
            >
              <span>{shipping.optionName}</span>
              <span>{formatPrice(shipping.shippingFee)}</span>
            </div>
          ))}
        </div>
      ) : null}

      <div className="mt-6 space-y-2 border-t border-sop-neutral-grayalpha-200 pt-4">
        <div className="flex justify-between sop-body-sm-regular text-sop-neutral-gray-300">
          <span>ยอดรวมสินค้า</span>
          <span>{formatPrice(order.subtotal)}</span>
        </div>
        <div className="flex justify-between sop-body-sm-regular text-sop-neutral-gray-300">
          <span>ค่าจัดส่ง</span>
          <span>{formatPrice(order.shippingFee)}</span>
        </div>
        {order.promotionUsages && order.promotionUsages.length > 0 ? (
          order.promotionUsages.map((usage) => (
            <div
              key={usage.code}
              className="flex justify-between sop-body-sm-regular text-sop-system-success-500"
            >
              <span>ส่วนลด ({usage.name})</span>
              <span>-{formatPrice(usage.discountAmount)}</span>
            </div>
          ))
        ) : order.discountAmount > 0 ? (
          <div className="flex justify-between sop-body-sm-regular text-sop-system-success-500">
            <span>ส่วนลด</span>
            <span>-{formatPrice(order.discountAmount)}</span>
          </div>
        ) : null}
        <div className="flex justify-between pt-2 sop-body-md-medium text-sop-secondary-600">
          <span>ยอดชำระเงิน</span>
          <span data-testid="order-confirmation-total">{formatPrice(order.total)}</span>
        </div>
      </div>
    </div>
  );
}
