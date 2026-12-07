import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearBuyNowCheckout,
  getBuyNowCheckout,
  setBuyNowCheckout,
  type BuyNowCheckoutPayload,
} from '@/lib/checkout/buyNowCheckout';
import {
  ActiveSaleCampaignItemsForProductsDocument,
  ProductByIdDocument,
} from '@/lib/graphql/generated/graphql';
import {
  didSelectedUnitPricesChange,
  loadBuyNowLivePrice,
  refreshDisplayedCheckoutPrices,
} from '@/lib/checkout/refreshCheckoutPrices';

const buyNowPayload: BuyNowCheckoutPayload = {
  productId: 'prod-1',
  variantId: 'var-1',
  quantity: 1,
  price: 100,
  compareAtPrice: null,
  productName: 'Dog Food',
  productSlug: 'dog-food',
  thumbnailUrl: null,
  storeId: 'store-1',
  storeName: 'ร้านทดสอบ',
  storeSlug: 'test-store',
  sku: 'DOG-1',
  stockQuantity: 8,
  optionsJson: null,
};

describe('refreshDisplayedCheckoutPrices (iss-0080)', () => {
  beforeEach(() => {
    clearBuyNowCheckout();
  });

  it('detects a price increase, decrease, and a drop to 0', () => {
    const displayed = [{ id: 'ci-1', productVariant: { price: 100 } }];
    expect(
      didSelectedUnitPricesChange(displayed, [{ id: 'ci-1', productVariant: { price: 150 } }]),
    ).toBe(true);
    expect(
      didSelectedUnitPricesChange(displayed, [{ id: 'ci-1', productVariant: { price: 40 } }]),
    ).toBe(true);
    expect(
      didSelectedUnitPricesChange(displayed, [{ id: 'ci-1', productVariant: { price: 0 } }]),
    ).toBe(true);
    expect(
      didSelectedUnitPricesChange(displayed, [{ id: 'ci-1', productVariant: { price: 100 } }]),
    ).toBe(false);
  });

  it('reports a cart price change from the refetched cart, including 0', async () => {
    const refetchCart = vi.fn().mockResolvedValue({
      data: {
        cart: {
          items: [{ id: 'ci-1', productVariant: { price: 0 } }],
        },
      },
    });

    const result = await refreshDisplayedCheckoutPrices({
      isBuyNow: false,
      selectedItems: [{ id: 'ci-1', productVariant: { price: 100 } }],
      refetchCart,
      loadBuyNowPrices: vi.fn(),
    });

    expect(result).toEqual({ priceChanged: true });
    expect(refetchCart).toHaveBeenCalledOnce();
  });

  it('returns null when the cart refetch fails so checkout cannot keep the stale total', async () => {
    const result = await refreshDisplayedCheckoutPrices({
      isBuyNow: false,
      selectedItems: [{ id: 'ci-1', productVariant: { price: 100 } }],
      refetchCart: vi.fn().mockRejectedValue(new Error('network')),
      loadBuyNowPrices: vi.fn(),
    });

    expect(result).toBeNull();
  });

  it('rewrites buy-now to the current catalog price of 0 (iss-0080)', async () => {
    setBuyNowCheckout(buyNowPayload);
    const client = {
      query: vi.fn(async (options: { query: unknown }) => {
        if (options.query === ProductByIdDocument) {
          return {
            data: {
              product: {
                compareAtPrice: null,
                variants: [{ id: 'var-1', price: 0, compareAtPrice: null, stockQuantity: 8 }],
              },
            },
          };
        }
        if (options.query === ActiveSaleCampaignItemsForProductsDocument) {
          return { data: { activeSaleCampaignItemsForProducts: [] } };
        }
        throw new Error('unexpected query');
      }),
    };

    const result = await refreshDisplayedCheckoutPrices({
      isBuyNow: true,
      selectedItems: [{ id: 'buy-now:var-1', productVariant: { price: 100 } }],
      refetchCart: vi.fn(),
      loadBuyNowPrices: (payload) => loadBuyNowLivePrice(client, payload),
    });

    expect(result).toEqual({ priceChanged: true });
    expect(getBuyNowCheckout()?.price).toBe(0);
    expect(client.query).toHaveBeenCalled();
  });

  it('applies a higher catalog price and an active sale percent to buy-now', async () => {
    setBuyNowCheckout(buyNowPayload);
    const client = {
      query: vi.fn(async (options: { query: unknown }) => {
        if (options.query === ProductByIdDocument) {
          return {
            data: {
              product: {
                compareAtPrice: 250,
                variants: [{ id: 'var-1', price: 200, compareAtPrice: null, stockQuantity: 3 }],
              },
            },
          };
        }
        return {
          data: {
            activeSaleCampaignItemsForProducts: [
              {
                campaignId: 'camp-1',
                campaignName: 'Sale',
                productId: 'prod-1',
                variantId: 'var-1',
                compareAtPrice: null,
                discountPercent: 10,
                priority: 1,
                expiresAt: null,
              },
            ],
          },
        };
      }),
    };

    const result = await refreshDisplayedCheckoutPrices({
      isBuyNow: true,
      selectedItems: [{ id: 'buy-now:var-1', productVariant: { price: 100 } }],
      refetchCart: vi.fn(),
      loadBuyNowPrices: (payload) => loadBuyNowLivePrice(client, payload),
    });

    expect(result).toEqual({ priceChanged: true });
    expect(getBuyNowCheckout()).toMatchObject({ price: 180, stockQuantity: 3 });
  });
});
