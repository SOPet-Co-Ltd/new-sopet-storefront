'use client';

import Image from 'next/image';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';

import { Button } from '@/components/atoms/Button';
import { showVariantRequiredToast } from '@/components/atoms/VariantRequiredToast/showVariantRequiredToast';
import { Bag5Icon } from '@/components/atoms/icons/inline/Bag5Icon';
import { ProductDetailQuantitySelection } from '@/components/molecules/ProductDetailQuantitySelection/ProductDetailQuantitySelection';
import { ProductVariants } from '@/components/molecules/ProductVariants/ProductVariants';
import {
  findVariantByOptions,
  getLowestPayableUnitPrice,
  resolvePurchaseVariant,
  type VariantOptions,
} from '@/components/organisms/ProductDetailsVariantSelection/variantUtils';
import {
  computeSaleUnitPrice,
  pickCampaignItem,
  resolveCompareAtPrice,
} from '@/lib/catalog/resolve-compare-at-price';
import { useActiveSaleCampaignItems } from '@/lib/hooks/useActiveSaleCampaignItems';
import type { ProductDetail } from '@/lib/hooks/useProduct';
import { cn } from '@/lib/utils';

export type ProductVariantPickerIntent = 'add-to-cart' | 'buy-now';

export type ProductVariantPickerSheetProps = {
  open: boolean;
  onClose: () => void;
  product: ProductDetail;
  selectedOptions: VariantOptions;
  onOptionChange: (optionKey: string, value: string) => void;
  productQuantity: number;
  setProductQuantity: React.Dispatch<React.SetStateAction<number>>;
  intent: ProductVariantPickerIntent;
  onConfirmAddToCart: () => Promise<void>;
  onConfirmBuyNow: () => void;
  confirmLoading: boolean;
  expiryDate?: string | null;
};

function formatThPrice(value: number): string {
  return value.toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function ProductVariantPickerSheet({
  open,
  onClose,
  product,
  selectedOptions,
  onOptionChange,
  productQuantity,
  setProductQuantity,
  intent,
  onConfirmAddToCart,
  onConfirmBuyNow,
  confirmLoading,
  expiryDate,
}: ProductVariantPickerSheetProps) {
  const purchaseVariant = useMemo(
    () => resolvePurchaseVariant(product.variants, selectedOptions),
    [product.variants, selectedOptions],
  );

  const { items: campaignItems } = useActiveSaleCampaignItems(product.storeId);
  const campaignItem = pickCampaignItem(campaignItems, product.id, purchaseVariant?.id ?? null);

  const catalogPrice = purchaseVariant?.price ?? product.basePrice;
  const variantUnitPrice =
    purchaseVariant != null
      ? (computeSaleUnitPrice(catalogPrice, campaignItem?.discountPercent) ?? catalogPrice)
      : getLowestPayableUnitPrice(product.variants, product.basePrice, product.id, campaignItems);

  const compareAtPrice =
    purchaseVariant != null
      ? resolveCompareAtPrice({
          sellPrice: catalogPrice,
          campaignItem,
          variantCompareAt: purchaseVariant.compareAtPrice ?? null,
          productCompareAt: product.compareAtPrice ?? null,
        })
      : null;

  const variantStock = purchaseVariant?.stockQuantity ?? 0;
  const showVariantPricing = purchaseVariant != null;
  const hasDiscount =
    showVariantPricing && compareAtPrice != null && compareAtPrice > variantUnitPrice;
  const savedAmount = hasDiscount ? compareAtPrice! - variantUnitPrice : 0;

  const safeQuantity = purchaseVariant
    ? Math.min(Math.max(productQuantity, 1), Math.max(variantStock, 1))
    : 1;

  const findVariantStock = (candidateOptions: VariantOptions) =>
    findVariantByOptions(product.variants, candidateOptions)?.stockQuantity ?? 0;

  const isOutOfStock = purchaseVariant != null && variantStock <= 0;
  const canConfirm = Boolean(purchaseVariant) && !isOutOfStock;
  const [highlightMissingOptions, setHighlightMissingOptions] = useState(false);

  useEffect(() => {
    if (purchaseVariant) {
      setHighlightMissingOptions(false);
    }
  }, [purchaseVariant]);

  const handleEscape = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    },
    [onClose],
  );

  useEffect(() => {
    if (!open) return;

    document.addEventListener('keydown', handleEscape);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, handleEscape]);

  const handleConfirm = () => {
    if (intent === 'buy-now' && purchaseVariant == null) {
      setHighlightMissingOptions(true);
      showVariantRequiredToast();
      return;
    }

    if (!canConfirm) return;

    if (intent === 'add-to-cart') {
      void onConfirmAddToCart().then(() => onClose());
      return;
    }

    onConfirmBuyNow();
    onClose();
  };

  const imageUrl = product.thumbnailUrl ?? product.images?.[0]?.imageUrl ?? null;

  if (!open || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      role="presentation"
      data-testid="product-variant-picker-overlay"
      className="fixed inset-0 z-[60] bg-black/40 lg:hidden"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="เลือกตัวเลือกสินค้า"
        data-testid="product-variant-picker-sheet"
        onClick={(event) => event.stopPropagation()}
        className={cn(
          'absolute bottom-0 left-0 right-0 flex max-h-[min(90dvh,640px)] flex-col overflow-hidden rounded-t-[24px] bg-sop-base-white',
        )}
      >
        <div className="shrink-0 px-6 pb-3 pt-5">
          <div className="flex gap-3">
            <div className="relative size-[88px] shrink-0 overflow-hidden rounded-[10.56px] bg-sop-neutral-gray-500">
              {imageUrl ? (
                <Image
                  src={imageUrl}
                  alt={product.name}
                  fill
                  sizes="88px"
                  className="object-cover"
                  unoptimized
                />
              ) : null}
            </div>
            <div className="flex min-w-0 flex-col justify-center">
              <span
                className="text-xl font-bold text-sop-secondary-600"
                data-testid="variant-picker-price"
              >
                ฿{formatThPrice(variantUnitPrice)}
              </span>
              {hasDiscount ? (
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-sop-neutral-grayalpha-400 line-through">
                    ฿{formatThPrice(compareAtPrice!)}
                  </span>
                  <span className="inline-flex items-center rounded-full bg-sop-secondary-100 px-sop-12px py-sop-4px text-sm font-medium text-sop-secondary-500">
                    ประหยัด ฿{Math.round(savedAmount).toLocaleString('th-TH')}
                  </span>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4">
          <ProductVariants
            product={product}
            selectedOptions={selectedOptions}
            onOptionChange={onOptionChange}
            findVariantStock={findVariantStock}
            highlightMissing={highlightMissingOptions}
          />

          {purchaseVariant ? (
            isOutOfStock ? (
              <p
                className="text-sm text-sop-secondary-500"
                data-testid="variant-picker-out-of-stock"
              >
                ตัวเลือกนี้สินค้าหมด
              </p>
            ) : (
              <ProductDetailQuantitySelection
                variantStock={variantStock}
                productQuantity={safeQuantity}
                setProductQuantity={setProductQuantity}
                expiryDate={expiryDate ?? product.expiryDate}
                showStock
                allowQuantityChange
              />
            )
          ) : null}
        </div>

        <div className="shrink-0 border-t border-sop-neutral-grayalpha-200 px-6 py-5">
          <Button
            type="button"
            variant="primary"
            size="xl"
            className="h-12 w-full rounded-full"
            disabled={intent === 'buy-now' ? isOutOfStock : !canConfirm}
            loading={confirmLoading}
            onClick={handleConfirm}
            data-testid="variant-picker-confirm"
          >
            {intent === 'add-to-cart' ? (
              <span className="inline-flex items-center gap-2">
                <Bag5Icon size={{ mobile: 16, desktop: 16 }} color="#FDFDFD" />
                เพิ่มใส่ตะกร้า
              </span>
            ) : (
              'ซื้อเลย'
            )}
          </Button>
        </div>
      </section>
    </div>,
    document.body,
  );
}
