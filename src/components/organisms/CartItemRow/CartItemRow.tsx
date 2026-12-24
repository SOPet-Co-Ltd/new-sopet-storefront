'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Checkbox } from '@/components/atoms/Checkbox';
import { CaretDownIcon } from '@/components/atoms/icons/inline/CaretDownIcon';
import { MinusSquareIcon } from '@/components/atoms/icons/inline/MinusSquareIcon';
import { PlusSquareIcon } from '@/components/atoms/icons/inline/PlusSquareIcon';
import { TrashIcon } from '@/components/atoms/icons/filled/TrashIcon';
import { CartVariantModal } from '@/components/organisms/CartVariantModal/CartVariantModal';
import type { CartItem } from '@/lib/cart/cartUtils';
import { getCartItemUnitPrice, isCartItemOutOfStock } from '@/lib/cart/cartUtils';
import { buildProductHref } from '@/lib/routing/productRoutes';

type CartItemRowProps = {
  item: CartItem;
  disabled?: boolean;
  selected: boolean;
  onToggleSelect: (itemId: string) => void;
  onUpdateQuantity: (itemId: string, quantity: number) => Promise<void>;
  onChangeVariant: (itemId: string, variantId: string, quantity: number) => Promise<void>;
  onRemove: (itemId: string) => Promise<void>;
};

function formatPrice(value: number): string {
  return value.toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function parseVariantLabel(optionsJson: string | null | undefined): string {
  if (!optionsJson) return '';

  try {
    const parsed = JSON.parse(optionsJson) as Record<string, string>;
    return Object.entries(parsed)
      .map(([key, value]) => `${key}: ${value}`)
      .join(', ');
  } catch {
    return '';
  }
}

export function CartItemRow({
  item,
  disabled = false,
  selected,
  onToggleSelect,
  onUpdateQuantity,
  onChangeVariant,
  onRemove,
}: CartItemRowProps) {
  const product = item.productVariant?.product;
  const unitPrice = getCartItemUnitPrice(item);
  const variantLabel = parseVariantLabel(item.productVariant?.optionsJson);
  const stockQuantity = item.productVariant?.stockQuantity ?? 0;
  const outOfStock = isCartItemOutOfStock(item);
  const rowDisabled = disabled || outOfStock;
  // Optimistic qty so rapid +/- clicks accumulate before server catch-up (SF-CART-020).
  // A server snapshot is applied only when it matches the quantity this row last
  // asked for, or when that request has settled on a different qty (stock cap).
  // Older responses must not bounce the number backward (iss-0076).
  const displayRef = useRef(item.quantity);
  const serverQtyRef = useRef(item.quantity);
  const intentRef = useRef<{ target: number; baseline: number } | null>(null);
  const settledTargetRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const [displayQuantity, setDisplayQuantity] = useState(item.quantity);
  const [settledTick, setSettledTick] = useState(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    serverQtyRef.current = item.quantity;
    const intent = intentRef.current;

    if (!intent) {
      if (displayRef.current !== item.quantity) {
        displayRef.current = item.quantity;
        setDisplayQuantity(item.quantity);
      }
      return;
    }

    if (item.quantity === intent.target) {
      displayRef.current = item.quantity;
      intentRef.current = null;
      settledTargetRef.current = null;
      setDisplayQuantity(item.quantity);
      return;
    }

    if (settledTargetRef.current === intent.target && item.quantity !== intent.baseline) {
      displayRef.current = item.quantity;
      intentRef.current = null;
      settledTargetRef.current = null;
      setDisplayQuantity(item.quantity);
    }
  }, [item.quantity, settledTick]);

  const canDecrement = !rowDisabled && displayQuantity >= 1;
  const canIncrement = !rowDisabled && displayQuantity < stockQuantity;
  const productName = product?.name ?? 'สินค้า';
  const [variantModalOpen, setVariantModalOpen] = useState(false);
  const [failedThumbnailUrl, setFailedThumbnailUrl] = useState<string | null>(null);
  const thumbnailImageError = failedThumbnailUrl === product?.thumbnailUrl;

  const bumpQuantity = (delta: number) => {
    const next = Math.min(Math.max(displayRef.current + delta, 0), stockQuantity);
    const baseline = serverQtyRef.current;
    displayRef.current = next;
    intentRef.current = { target: next, baseline };
    settledTargetRef.current = null;
    setDisplayQuantity(next);

    void onUpdateQuantity(item.id, next).then(
      () => {
        if (!mountedRef.current || intentRef.current?.target !== next) return;
        // Stock can cap below the click. Adopt that snapshot once this request
        // is still the latest one. An unchanged server qty means the response
        // has not been published yet — keep the optimistic number (iss-0076).
        if (serverQtyRef.current !== baseline) {
          displayRef.current = serverQtyRef.current;
          intentRef.current = null;
          settledTargetRef.current = null;
          setDisplayQuantity(serverQtyRef.current);
          return;
        }
        settledTargetRef.current = next;
        setSettledTick((tick) => tick + 1);
      },
      () => {
        if (!mountedRef.current || intentRef.current?.target !== next) return;
        intentRef.current = null;
        settledTargetRef.current = null;
        displayRef.current = serverQtyRef.current;
        setDisplayQuantity(serverQtyRef.current);
      },
    );
  };

  return (
    <div
      className="flex gap-3 border-b border-sop-neutral-grayalpha-200 py-4 last:border-0 lg:gap-4"
      data-testid={`cart-item-${item.id}`}
    >
      <Checkbox
        checked={outOfStock ? false : selected}
        onChange={() => onToggleSelect(item.id)}
        disabled={rowDisabled}
        aria-label={`เลือก ${productName}`}
        className="mt-1 lg:mt-0 lg:self-center"
      />

      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-sop-12px bg-sop-neutral-gray-500">
        {product?.thumbnailUrl && !thumbnailImageError ? (
          <Image
            src={product.thumbnailUrl}
            alt={productName}
            width={80}
            height={80}
            className="h-full w-full object-cover"
            onError={() => setFailedThumbnailUrl(product?.thumbnailUrl ?? null)}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center sop-body-xs-regular text-sop-neutral-gray-400">
            ไม่มีรูป
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2 lg:flex-row lg:items-center lg:gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              {product?.id ? (
                <Link
                  href={buildProductHref(product, { encode: true })}
                  className="sop-body-sm-medium text-sop-neutral-gray-300 line-clamp-2"
                >
                  {productName}
                </Link>
              ) : (
                <p className="sop-body-sm-medium text-sop-neutral-gray-300">{productName}</p>
              )}
              {outOfStock ? (
                <p
                  className="mt-1 sop-body-xs-medium text-sop-system-error-500"
                  data-testid={`cart-item-oos-${item.id}`}
                >
                  สินค้าหมด
                </p>
              ) : null}
            </div>

            <button
              type="button"
              disabled={disabled}
              className="shrink-0 cursor-pointer text-sop-neutral-gray-400 transition-colors hover:text-sop-secondary-500 disabled:opacity-40 lg:hidden"
              aria-label={`ลบ ${productName} ออกจากตะกร้า`}
              onClick={() => void onRemove(item.id)}
            >
              <TrashIcon size={{ mobile: 20 }} />
            </button>
          </div>

          {variantLabel ? (
            <button
              type="button"
              disabled={rowDisabled}
              onClick={() => setVariantModalOpen(true)}
              aria-haspopup="dialog"
              aria-label={`เปลี่ยนตัวเลือกสินค้าของ ${productName}`}
              className="inline-flex w-fit max-w-full cursor-pointer items-center gap-2 rounded-sop-8px border border-sop-neutral-grayalpha-300 px-3 py-1.5 sop-body-xs-regular text-sop-neutral-gray-300 transition-colors hover:border-sop-neutral-grayalpha-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span className="truncate">{variantLabel}</span>
              <CaretDownIcon size={{ mobile: 16 }} className="shrink-0 text-sop-neutral-gray-400" />
            </button>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-3 lg:justify-end lg:gap-6">
          <p className="sop-body-md-medium text-sop-secondary-600 lg:order-1 lg:w-24 lg:text-right">
            ฿{formatPrice(unitPrice)}
          </p>

          <div className="flex items-center gap-3 lg:order-2">
            <button
              type="button"
              disabled={!canDecrement}
              className="cursor-pointer disabled:cursor-not-allowed"
              aria-label="ลดจำนวน"
              onClick={() => bumpQuantity(-1)}
            >
              <MinusSquareIcon
                size={{ mobile: 24 }}
                color={canDecrement ? '#211f23' : '#22222947'}
                strokeWidth={1.5}
              />
            </button>
            <span
              className="inline-block w-8 shrink-0 text-center sop-body-sm-regular text-sop-neutral-gray-300"
              data-testid={`cart-item-quantity-${item.id}`}
            >
              {displayQuantity}
            </span>
            <button
              type="button"
              disabled={!canIncrement}
              className="cursor-pointer disabled:cursor-not-allowed"
              aria-label="เพิ่มจำนวน"
              onClick={() => bumpQuantity(1)}
            >
              <PlusSquareIcon
                size={{ mobile: 24 }}
                color={!canIncrement ? '#22222947' : '#211f23'}
                strokeWidth={1.5}
              />
            </button>
          </div>

          <button
            type="button"
            disabled={disabled}
            className="hidden shrink-0 cursor-pointer text-sop-neutral-gray-400 transition-colors hover:text-sop-secondary-500 disabled:opacity-40 lg:order-3 lg:inline-flex"
            aria-label={`ลบ ${productName} ออกจากตะกร้า`}
            onClick={() => void onRemove(item.id)}
          >
            <TrashIcon size={{ mobile: 22 }} />
          </button>
        </div>
      </div>

      {variantModalOpen ? (
        <CartVariantModal
          // Remount when the underlying variant/quantity changes so the modal's
          // local selection state always starts fresh from the latest cart item.
          key={`${item.id}:${item.productVariant?.optionsJson ?? ''}:${item.quantity}`}
          item={item}
          onClose={() => setVariantModalOpen(false)}
          onConfirm={(variantId, quantity) => onChangeVariant(item.id, variantId, quantity)}
        />
      ) : null}
    </div>
  );
}
