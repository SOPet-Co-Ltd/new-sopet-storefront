'use client';

import Image from 'next/image';
import { useState } from 'react';
import type { CartItem } from '@/lib/cart/cartUtils';
import { getCartItemCompareAtPrice, getCartItemUnitPrice } from '@/lib/cart/cartUtils';
import { CheckoutOrderLineFreeUnitIndicator } from './CheckoutOrderLineFreeUnitIndicator';
import { formatCheckoutPrice, formatCheckoutVariantLabel } from './checkoutOrderItemUtils';

type CheckoutOrderItemRowProps = {
  item: CartItem;
  /** Gate A: free units from validatePromotion.freeUnits allocation only. */
  freeQuantity?: number;
};

export function CheckoutOrderItemRow({ item, freeQuantity = 0 }: CheckoutOrderItemRowProps) {
  const unitPrice = getCartItemUnitPrice(item);
  const compareAtPrice = getCartItemCompareAtPrice(item);
  const product = item.productVariant?.product;
  const variantLabel = formatCheckoutVariantLabel(item.productVariant?.optionsJson);
  const [failedThumbnailUrl, setFailedThumbnailUrl] = useState<string | null>(null);
  const thumbnailFailed = failedThumbnailUrl === product?.thumbnailUrl;
  const thumbnailSrc =
    !thumbnailFailed && product?.thumbnailUrl ? product.thumbnailUrl : '/images/placeholder.svg';

  return (
    <div className="flex min-w-0 items-center justify-between gap-sop-16px lg:gap-sop-20px">
      <div className="flex min-w-0 flex-1 items-start gap-sop-16px lg:gap-sop-20px">
        <div className="relative aspect-square h-sop-80px w-sop-80px shrink-0 overflow-hidden rounded-sop-8px bg-sop-additionalblue-300">
          <Image
            src={thumbnailSrc}
            alt={product?.name ?? 'สินค้า'}
            fill
            className="object-cover"
            onError={() => setFailedThumbnailUrl(product?.thumbnailUrl ?? null)}
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-sop-8px">
          <span className="line-clamp-2 sop-body-sm-regular text-sop-neutral-gray-300 lg:sop-body-md-regular">
            {product?.name ?? 'สินค้า'}
          </span>
          {variantLabel ? (
            <span className="sop-body-xs-regular text-sop-neutral-gray-400">{variantLabel}</span>
          ) : null}
          <CheckoutOrderLineFreeUnitIndicator freeQuantity={freeQuantity} />
        </div>
      </div>

      <div className="flex shrink-0 flex-col items-end justify-center gap-sop-4px">
        <span className="sop-body-sm-regular text-sop-neutral-gray-400 lg:sop-headline-sm-regular">
          x{item.quantity}
        </span>
        <div className="flex flex-wrap items-baseline justify-end gap-1">
          <span
            className="sop-body-sm-medium text-sop-base-black lg:sop-body-lg-medium"
            data-testid="checkout-order-item-unit-price"
          >
            {formatCheckoutPrice(unitPrice)}
          </span>
          {compareAtPrice != null ? (
            <span
              className="sop-strike-sm-regular text-sop-neutral-grayalpha-400 lg:sop-strike-md-regular"
              data-testid="checkout-order-item-compare-at"
            >
              {formatCheckoutPrice(compareAtPrice)}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
