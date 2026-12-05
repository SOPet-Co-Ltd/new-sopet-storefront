import {
  computeSaleUnitPrice,
  pickCampaignItem,
  resolveCompareAtPrice,
} from '@/lib/catalog/resolve-compare-at-price';
import {
  getBuyNowCheckout,
  setBuyNowCheckout,
  type BuyNowCheckoutPayload,
} from '@/lib/checkout/buyNowCheckout';
import { ERROR_CODES } from '@/lib/errors/errorCodes';
import { getErrorMessageByCode } from '@/lib/errors/getErrorMessage';
import {
  ActiveSaleCampaignItemsForProductsDocument,
  ProductByIdDocument,
  type ActiveSaleCampaignItemsForProductsQuery,
  type ProductByIdQuery,
} from '@/lib/graphql/generated/graphql';

/** iss-0080: catalog price moved while the customer was on checkout. */
export const CHECKOUT_PRICE_CHANGED_MESSAGE = getErrorMessageByCode(ERROR_CODES.PRICE_CHANGED);

export const CHECKOUT_PRICE_REFRESH_FAILED_MESSAGE =
  'ไม่สามารถตรวจสอบราคาล่าสุดได้ กรุณาลองอีกครั้ง';

export type CheckoutPriceLine = {
  id: string;
  productVariant?: { price?: number | null } | null;
};

export type RefreshCheckoutPricesResult = {
  priceChanged: boolean;
};

type PriceQueryClient = {
  query: (options: {
    query: unknown;
    variables: Record<string, unknown>;
    fetchPolicy: 'network-only';
  }) => Promise<{ data?: unknown }>;
};

function priceSatang(price: number): number {
  return Math.round(price * 100);
}

function lineUnitPrice(item: CheckoutPriceLine): number {
  return item.productVariant?.price ?? 0;
}

export function didSelectedUnitPricesChange(
  displayed: CheckoutPriceLine[],
  fresh: CheckoutPriceLine[],
): boolean {
  const freshById = new Map(fresh.map((item) => [item.id, lineUnitPrice(item)]));
  return displayed.some((item) => {
    const next = freshById.get(item.id);
    if (next == null) return true;
    return priceSatang(next) !== priceSatang(lineUnitPrice(item));
  });
}

export function readRefetchedCartItems(result: unknown): CheckoutPriceLine[] | null {
  if (!result || typeof result !== 'object') return null;
  const items = (result as { data?: { cart?: { items?: unknown } } }).data?.cart?.items;
  if (!Array.isArray(items)) return null;
  return items as CheckoutPriceLine[];
}

export type LiveVariantPrice = {
  price: number;
  compareAtPrice: number | null;
  stockQuantity: number;
};

export async function loadBuyNowLivePrice(
  client: PriceQueryClient,
  payload: BuyNowCheckoutPayload,
): Promise<LiveVariantPrice | null> {
  try {
    const productResult = await client.query({
      query: ProductByIdDocument,
      variables: { id: payload.productId },
      fetchPolicy: 'network-only',
    });
    const product = (productResult.data as ProductByIdQuery | undefined)?.product;
    const variant = product?.variants?.find((entry) => entry.id === payload.variantId);
    if (!product || !variant) return null;

    const campaignResult = await client.query({
      query: ActiveSaleCampaignItemsForProductsDocument,
      variables: { productIds: [payload.productId] },
      fetchPolicy: 'network-only',
    });
    const campaigns =
      (campaignResult.data as ActiveSaleCampaignItemsForProductsQuery | undefined)
        ?.activeSaleCampaignItemsForProducts ?? [];
    const campaign = pickCampaignItem(campaigns, payload.productId, payload.variantId);
    const price = computeSaleUnitPrice(variant.price, campaign?.discountPercent) ?? variant.price;

    return {
      price,
      compareAtPrice: resolveCompareAtPrice({
        sellPrice: variant.price,
        campaignItem: campaign,
        variantCompareAt: variant.compareAtPrice,
        productCompareAt: product.compareAtPrice,
      }),
      stockQuantity: variant.stockQuantity,
    };
  } catch {
    return null;
  }
}

/**
 * Re-read payable unit prices from the server.
 * Cart checkout refetches the cart (sale price included). Buy-now rewrites the
 * session snapshot from the current catalog price so the summary is not stuck
 * on the price from when the customer tapped buy-now.
 */
export async function refreshDisplayedCheckoutPrices(params: {
  isBuyNow: boolean;
  selectedItems: CheckoutPriceLine[];
  refetchCart: () => Promise<unknown>;
  loadBuyNowPrices: (payload: BuyNowCheckoutPayload) => Promise<LiveVariantPrice | null>;
}): Promise<RefreshCheckoutPricesResult | null> {
  if (params.isBuyNow) {
    const payload = getBuyNowCheckout();
    if (!payload) return null;
    const live = await params.loadBuyNowPrices(payload);
    if (!live) return null;
    const priceChanged = priceSatang(payload.price) !== priceSatang(live.price);
    const compareAtChanged = (payload.compareAtPrice ?? null) !== live.compareAtPrice;
    const stockChanged = payload.stockQuantity !== live.stockQuantity;
    if (priceChanged || compareAtChanged || stockChanged) {
      setBuyNowCheckout({
        ...payload,
        price: live.price,
        compareAtPrice: live.compareAtPrice,
        stockQuantity: live.stockQuantity,
      });
    }
    return { priceChanged };
  }

  try {
    const fresh = readRefetchedCartItems(await params.refetchCart());
    if (!fresh) return null;
    return { priceChanged: didSelectedUnitPricesChange(params.selectedItems, fresh) };
  } catch {
    return null;
  }
}
