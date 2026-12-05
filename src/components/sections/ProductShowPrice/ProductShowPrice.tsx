import { ProductFlashSaleStrip } from '@/components/molecules/ProductFlashSaleStrip/ProductFlashSaleStrip';
import {
  computeSaleUnitPrice,
  pickCampaignItem,
  resolveCompareAtPrice,
} from '@/lib/catalog/resolve-compare-at-price';
import { useActiveSaleCampaignItems } from '@/lib/hooks/useActiveSaleCampaignItems';
import type { ProductDetail } from '@/lib/hooks/useProduct';
import {
  getLowestPayableUnitPrice,
  resolvePurchaseVariant,
  type VariantOptions,
} from '@/components/organisms/ProductDetailsVariantSelection/variantUtils';
import { priceUnavailableLabel } from '@/components/organisms/ProductDetailsVariantSelection/purchaseAvailability';

type ProductShowPriceProps = {
  product: ProductDetail;
  selectedOptions: VariantOptions;
};

function formatPrice(value: number): string {
  return value.toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function ProductShowPrice({ product, selectedOptions }: ProductShowPriceProps) {
  const purchaseVariant = resolvePurchaseVariant(product.variants, selectedOptions);

  const { items: campaignItems } = useActiveSaleCampaignItems(product.storeId);

  const showVariantPricing = purchaseVariant != null;

  const catalogPrice = purchaseVariant?.price ?? product.basePrice;

  const campaignItem = pickCampaignItem(campaignItems, product.id, purchaseVariant?.id ?? null);

  const saleUnit = showVariantPricing
    ? computeSaleUnitPrice(catalogPrice, campaignItem?.discountPercent)
    : null;

  const displayPrice = showVariantPricing
    ? (saleUnit ?? catalogPrice)
    : getLowestPayableUnitPrice(product.variants, product.basePrice, product.id, campaignItems);

  const compareAtPrice = showVariantPricing
    ? resolveCompareAtPrice({
        sellPrice: catalogPrice,
        campaignItem,
        variantCompareAt: purchaseVariant?.compareAtPrice ?? null,
        productCompareAt: product.compareAtPrice ?? null,
      })
    : null;

  const hasPrice = displayPrice > 0;
  const unavailableLabel = priceUnavailableLabel({
    regionRestricted: false,
    zeroPrice: !hasPrice,
  });
  const hasDiscount = showVariantPricing && compareAtPrice != null && compareAtPrice > displayPrice;
  const discountPercent =
    campaignItem?.discountPercent != null && saleUnit != null
      ? Math.round(campaignItem.discountPercent)
      : hasDiscount
        ? Math.round(((compareAtPrice! - displayPrice) / compareAtPrice!) * 100)
        : 0;

  const savedAmount = hasDiscount ? compareAtPrice! - displayPrice : 0;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline gap-3">
        {hasPrice ? (
          <>
            <span
              className="text-2xl font-bold text-sop-secondary-600 lg:text-3xl"
              data-testid="variant-price"
            >
              ฿{formatPrice(displayPrice)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-sm font-semibold text-sop-neutral-grayalpha-400 line-through lg:text-lg">
                  ฿{formatPrice(compareAtPrice!)}
                </span>
                <span className="inline-flex items-center rounded-full bg-sop-secondary-100 px-sop-12px py-sop-4px sop-body-sm-regular font-semibold text-sop-secondary-500">
                  ประหยัด ฿{Math.round(savedAmount).toLocaleString('th-TH')}
                </span>
              </>
            )}
          </>
        ) : (
          <span className="label-md text-secondary pt-2 pb-4">{unavailableLabel}</span>
        )}
      </div>
      {hasDiscount && saleUnit != null ? (
        <p
          className="mt-1.5 sop-body-xs-regular text-sop-neutral-grayalpha-500"
          data-testid="payable-price-hint"
        >
          ราคาที่ไฮไลต์คือราคาที่ชำระแล้วหลังส่วนลดแคมเปญ — โปรโมชันตอนเช็คเอาต์ยังใช้ต่อท้ายได้
        </p>
      ) : null}
      {hasDiscount && discountPercent > 0 && campaignItem ? (
        <ProductFlashSaleStrip
          discountPercent={discountPercent}
          expiresAt={campaignItem.expiresAt}
          campaignName={campaignItem.campaignName}
        />
      ) : null}
    </div>
  );
}
