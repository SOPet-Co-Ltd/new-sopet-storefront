'use client';

import { useRouter } from 'next/navigation';
import { type RefObject, useEffect, useMemo, useRef, useState } from 'react';

import { Button } from '@/components/atoms/Button';
import { HeartFillIcon } from '@/components/atoms/icons/filled/HeartFillIcon';
import { HeartIcon } from '@/components/atoms/icons/filled/HeartIcon';
import { Bag5Icon } from '@/components/atoms/icons/inline/Bag5Icon';
import { ShareArrowIcon } from '@/components/atoms/icons/outline/ShareArrowIcon';
import { ProductDetailQuantitySelection } from '@/components/molecules/ProductDetailQuantitySelection/ProductDetailQuantitySelection';
import { ProductVariants } from '@/components/molecules/ProductVariants/ProductVariants';

import { trackAddToCart } from '@/lib/analytics';
import { flyToCart, getProductFlyImageUrl } from '@/lib/cart/flyToCart';
import { buildBuyNowCheckoutPayload, setBuyNowCheckout } from '@/lib/checkout/buyNowCheckout';
import {
  computeSaleUnitPrice,
  pickCampaignItem,
  resolveCompareAtPrice,
} from '@/lib/catalog/resolve-compare-at-price';
import { useActiveSaleCampaignItems } from '@/lib/hooks/useActiveSaleCampaignItems';
import type { ProductDetail } from '@/lib/hooks/useProduct';
import { useCart } from '@/lib/providers/CartProvider';
import { cn } from '@/lib/utils';

import {
  showVariantRequiredToast,
  VARIANT_REQUIRED_EVENT,
} from '@/components/atoms/VariantRequiredToast/showVariantRequiredToast';
import { ProductVariantPickerSheet } from '@/components/organisms/ProductVariantPickerSheet';
import { useElementInView } from '@/hooks/useElementInView';
import { useIsMobile } from '@/hooks/useIsMobile';
import { scrollToProductDetails } from '@/lib/product/scrollToProductDetails';

import {
  findVariantByOptions,
  getLowestPayableUnitPrice,
  resolvePurchaseVariant,
  singleChoiceOptions,
  type VariantOptions,
} from './variantUtils';
import { cartActionLabel, priceUnavailableLabel } from './purchaseAvailability';
import type { ProductVariantPickerIntent } from '@/components/organisms/ProductVariantPickerSheet';

function formatThPrice(value: number): string {
  return value.toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export type ProductDetailsVariantSelectionProps = {
  product: ProductDetail;
  selectedOptions: VariantOptions;
  onSelectedOptionsChange: (options: VariantOptions) => void;
  onVariantChange?: (
    variantId: string | null,
    price: number,
    stockQuantity: number,
    quantity: number,
  ) => void;
  expiryDate?: string | null;
  onShare?: () => void;
  onWishlist?: () => void;
  isWishlisted?: boolean;
  wishlistLoading?: boolean;
  /** Main PDP article; used on mobile to open the variant sheet when scrolled off-screen. */
  purchaseSectionRef?: RefObject<HTMLElement | null>;
};

export default function ProductDetailsVariantSelection({
  product,
  selectedOptions,
  onSelectedOptionsChange,
  onVariantChange,
  expiryDate,
  onShare,
  onWishlist,
  isWishlisted = false,
  wishlistLoading = false,
  purchaseSectionRef,
}: ProductDetailsVariantSelectionProps) {
  const router = useRouter();

  const { addItem } = useCart();

  const [productQuantity, setProductQuantity] = useState(1);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [isBuyingNow, setIsBuyingNow] = useState(false);
  const [variantPickerOpen, setVariantPickerOpen] = useState(false);
  const [variantPickerIntent, setVariantPickerIntent] =
    useState<ProductVariantPickerIntent>('add-to-cart');
  const [highlightMissingOptions, setHighlightMissingOptions] = useState(false);

  const isBelowLg = useIsMobile(1024);
  const isPurchaseSectionInView = useElementInView(purchaseSectionRef, { enabled: isBelowLg });

  const addToCartButtonRef = useRef<HTMLButtonElement>(null);

  const purchaseVariant = useMemo(
    () => resolvePurchaseVariant(product.variants, selectedOptions),
    [product.variants, selectedOptions],
  );

  const { items: campaignItems } = useActiveSaleCampaignItems(product.storeId);

  const campaignItem = pickCampaignItem(campaignItems, product.id, purchaseVariant?.id ?? null);

  const variantId = purchaseVariant?.id ?? null;

  const variantStock = purchaseVariant?.stockQuantity ?? 0;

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

  const isZeroPrice = variantUnitPrice <= 0;
  // No product field represents a region restriction. Price 0 must not imply one.
  const isRegionRestricted = false;
  const hasAnyPrice = !isZeroPrice && !isRegionRestricted;
  const isOutOfStock = variantId != null && variantStock <= 0;
  const cartLabel = cartActionLabel({
    regionRestricted: isRegionRestricted,
    zeroPrice: isZeroPrice,
    outOfStock: isOutOfStock,
  });
  const unavailableLabel = priceUnavailableLabel({
    regionRestricted: isRegionRestricted,
    zeroPrice: isZeroPrice,
  });

  const variantRequired = hasAnyPrice && variantId == null;

  const shouldOpenMobileVariantSheet = isBelowLg && (variantRequired || !isPurchaseSectionInView);

  const safeQuantity = purchaseVariant
    ? Math.min(Math.max(productQuantity, 1), Math.max(variantStock, 1))
    : 1;

  const findVariantStock = (candidateOptions: VariantOptions) =>
    findVariantByOptions(product.variants, candidateOptions)?.stockQuantity ?? 0;

  useEffect(() => {
    onVariantChange?.(variantId, variantUnitPrice, variantStock, safeQuantity);
  }, [onVariantChange, safeQuantity, variantId, variantUnitPrice, variantStock]);

  useEffect(() => {
    const highlight = () => setHighlightMissingOptions(true);
    window.addEventListener(VARIANT_REQUIRED_EVENT, highlight);
    return () => window.removeEventListener(VARIANT_REQUIRED_EVENT, highlight);
  }, []);

  const syncOptionsToUrl = (nextOptions: VariantOptions) => {
    if (typeof window === 'undefined') return;

    const url = new URL(window.location.href);
    const params = url.searchParams;

    Object.keys(nextOptions).forEach((key) => {
      params.delete(key);

      const value = nextOptions[key];

      if (value) {
        params.set(key, value);
      }
    });

    const newSearch = params.toString();

    const newUrl = newSearch ? `${url.pathname}?${newSearch}` : url.pathname;

    window.history.replaceState(null, '', newUrl);
  };

  const handleOptionChange = (optionKey: string, value: string) => {
    setHighlightMissingOptions(false);
    setProductQuantity(1);

    const nextOptions = {
      ...selectedOptions,
      [optionKey]: value,
    };

    onSelectedOptionsChange(nextOptions);

    syncOptionsToUrl(nextOptions);
  };

  const pushAddToCartEvent = () => {
    if (!variantId) return;

    trackAddToCart({
      value: variantUnitPrice * safeQuantity,
      items: [
        {
          item_id: product.id,
          item_name: product.name,
          item_brand: product.store?.name ?? undefined,
          item_category: product.category ?? undefined,
          item_variant: variantId,
          price: variantUnitPrice,
          quantity: safeQuantity,
        },
      ],
    });
  };

  const handleAddToCart = async () => {
    if (!variantId || isOutOfStock || !hasAnyPrice) {
      return;
    }

    const source = addToCartButtonRef.current;

    if (source) {
      flyToCart({
        source,
        imageUrl: getProductFlyImageUrl(product),
      });
    }

    try {
      setIsAddingToCart(true);

      await addItem(variantId, safeQuantity);

      pushAddToCartEvent();
    } finally {
      setIsAddingToCart(false);
    }
  };

  const preselectSingleChoice = () => {
    const sole = singleChoiceOptions(product.variants);
    if (!sole) return;

    const nextOptions = { ...selectedOptions, ...sole };
    const changed = Object.entries(sole).some(([key, value]) => selectedOptions[key] !== value);
    if (!changed) return;

    onSelectedOptionsChange(nextOptions);
    syncOptionsToUrl(nextOptions);
  };

  const handleAddToCartClick = () => {
    if (shouldOpenMobileVariantSheet) {
      preselectSingleChoice();
      setVariantPickerIntent('add-to-cart');
      setVariantPickerOpen(true);
      return;
    }

    if (variantRequired) {
      scrollToProductDetails();
      showVariantRequiredToast();
      return;
    }

    void handleAddToCart();
  };

  const handleBuyNowClick = () => {
    if (shouldOpenMobileVariantSheet) {
      preselectSingleChoice();
      setVariantPickerIntent('buy-now');
      setVariantPickerOpen(true);
      return;
    }

    if (variantRequired) {
      scrollToProductDetails();
      setHighlightMissingOptions(true);
      showVariantRequiredToast();
      return;
    }

    void handleBuyNow();
  };

  const handleBuyNow = () => {
    if (!variantId || isOutOfStock || !hasAnyPrice || safeQuantity < 1) {
      return;
    }

    const payload = buildBuyNowCheckoutPayload({
      product,
      variantId,
      quantity: safeQuantity,
      price: variantUnitPrice,
      compareAtPrice,
    });

    if (!payload) return;

    try {
      setIsBuyingNow(true);

      // Buy now is checkout-only:
      // do not merge into the customer cart.
      setBuyNowCheckout(payload);

      router.push('/checkout?mode=buy-now');
    } finally {
      setIsBuyingNow(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 lg:gap-8" data-testid="product-variant-selection">
      <ProductVariants
        product={product}
        selectedOptions={selectedOptions}
        onOptionChange={handleOptionChange}
        findVariantStock={findVariantStock}
        highlightMissing={highlightMissingOptions}
      />

      <ProductDetailQuantitySelection
        variantStock={variantStock}
        productQuantity={safeQuantity}
        setProductQuantity={setProductQuantity}
        expiryDate={expiryDate ?? product.expiryDate}
        showStock={Boolean(purchaseVariant)}
        allowQuantityChange={Boolean(purchaseVariant)}
      />

      <div className="flex flex-col gap-3">
        <div className="fixed bottom-0 left-0 right-0 z-50 flex flex-col gap-2 rounded-t-[24px] bg-white px-4 py-3 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] lg:static lg:z-auto lg:flex-row lg:items-center lg:gap-3 lg:rounded-none lg:bg-transparent lg:px-0 lg:py-0 lg:shadow-none">
          {hasAnyPrice ? (
            <div className="flex min-w-0 items-baseline justify-between gap-2 lg:hidden">
              <span
                className="text-xl font-bold text-sop-secondary-600"
                data-testid="mobile-sticky-variant-price"
              >
                ฿{formatThPrice(variantUnitPrice)}
              </span>
              {purchaseVariant != null &&
              compareAtPrice != null &&
              compareAtPrice > variantUnitPrice ? (
                <span className="text-sm font-semibold text-sop-neutral-grayalpha-400 line-through">
                  ฿{formatThPrice(compareAtPrice)}
                </span>
              ) : null}
            </div>
          ) : unavailableLabel ? (
            <span
              className="text-sm font-medium text-sop-neutral-gray-400 lg:hidden"
              data-testid="mobile-sticky-variant-price"
            >
              {unavailableLabel}
            </span>
          ) : null}

          <div className="flex w-full items-center gap-3">
            <Button
              ref={addToCartButtonRef}
              type="button"
              onClick={handleAddToCartClick}
              disabled={isOutOfStock || !hasAnyPrice}
              loading={isAddingToCart}
              size="xl"
              variant="secondary"
              className={cn(
                'flex h-11 items-center justify-center rounded-full border border-sop-secondary-500 text-sop-secondary-500 hover:bg-sop-secondary-50 lg:h-12 lg:min-w-0 lg:flex-1 lg:border-2 lg:bg-sop-base-white lg:font-medium lg:text-sm lg:hover:bg-sop-secondary-100',
                isOutOfStock || !hasAnyPrice
                  ? 'min-w-0 flex-1 px-2 text-xs font-medium leading-tight lg:px-4 lg:text-sm'
                  : 'w-11 flex-shrink-0 !p-0 lg:w-auto lg:px-4',
              )}
              aria-busy={isAddingToCart}
              aria-label={
                isAddingToCart
                  ? 'กำลังเพิ่มสินค้าลงตะกร้า กรุณารอสักครู่'
                  : !hasAnyPrice || isOutOfStock
                    ? cartLabel
                    : `เพิ่ม ${product.name} ลงตะกร้า`
              }
            >
              <span className="inline-flex items-center justify-center gap-1.5 lg:gap-2">
                {hasAnyPrice && !isOutOfStock ? (
                  <span className="inline-flex items-center justify-center lg:hidden">
                    <Bag5Icon size={{ mobile: 24, desktop: 20 }} color="#ff6f61" />
                  </span>
                ) : null}
                <span className="hidden items-center justify-center lg:inline-flex">
                  <Bag5Icon size={{ mobile: 24, desktop: 20 }} color="#ff6f61" />
                </span>
                <span
                  className={cn(
                    isOutOfStock || !hasAnyPrice
                      ? 'inline text-center leading-tight'
                      : 'hidden lg:inline',
                  )}
                >
                  {cartLabel}
                </span>
              </span>
            </Button>

            <Button
              type="button"
              onClick={handleBuyNowClick}
              disabled={isOutOfStock || !hasAnyPrice}
              loading={isBuyingNow}
              size="xl"
              variant="primary"
              className="h-11 min-w-0 flex-1 rounded-full bg-sop-primary-500 px-2 font-medium text-sm text-white shadow-xs hover:bg-sop-primary-600 lg:h-12 lg:px-4 lg:text-sm"
              aria-busy={isBuyingNow}
              aria-label={
                isBuyingNow
                  ? 'กำลังดำเนินการซื้อสินค้า กรุณารอสักครู่'
                  : !hasAnyPrice
                    ? cartLabel
                    : isOutOfStock
                      ? 'สินค้าหมด'
                      : `ซื้อ ${product.name} เลย`
              }
            >
              <span className="block text-center leading-tight">ซื้อเลย</span>
            </Button>
          </div>
        </div>

        {/* On mobile: Share & Wishlist buttons in the action row */}
        <div className="flex items-center gap-2 lg:hidden">
          {onShare && (
            <button
              type="button"
              onClick={onShare}
              className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-sop-neutral-grayalpha-200 text-sop-neutral-gray-300 transition-colors hover:bg-sop-neutral-gray-500"
              aria-label={`แชร์ ${product.name}`}
            >
              <ShareArrowIcon size={{ mobile: 20, desktop: 20 }} color="#454547" />
            </button>
          )}
          {onWishlist && (
            <button
              type="button"
              onClick={onWishlist}
              disabled={wishlistLoading}
              aria-pressed={isWishlisted}
              className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-sop-neutral-grayalpha-200 transition-colors hover:bg-sop-neutral-gray-500 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label={
                isWishlisted
                  ? `นำ ${product.name} ออกจากรายการโปรด`
                  : `เพิ่ม ${product.name} ในรายการโปรด`
              }
            >
              {isWishlisted ? (
                <HeartFillIcon size={{ mobile: 20, desktop: 20 }} color="#ff6f61" />
              ) : (
                <HeartIcon size={{ mobile: 20, desktop: 20 }} color="#ff6f61" />
              )}
            </button>
          )}
        </div>
        <div aria-live="polite" aria-atomic="true" className="sr-only">
          {isAddingToCart && 'กำลังเพิ่มสินค้าลงตะกร้า'}

          {isBuyingNow && 'กำลังดำเนินการซื้อสินค้า'}
        </div>
      </div>

      <ProductVariantPickerSheet
        open={variantPickerOpen}
        onClose={() => setVariantPickerOpen(false)}
        product={product}
        selectedOptions={selectedOptions}
        onOptionChange={handleOptionChange}
        productQuantity={productQuantity}
        setProductQuantity={setProductQuantity}
        intent={variantPickerIntent}
        onConfirmAddToCart={handleAddToCart}
        onConfirmBuyNow={handleBuyNow}
        confirmLoading={variantPickerIntent === 'add-to-cart' ? isAddingToCart : isBuyingNow}
        expiryDate={expiryDate ?? product.expiryDate}
      />
    </div>
  );
}
