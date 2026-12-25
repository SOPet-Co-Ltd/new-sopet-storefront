import { graphql, http, HttpResponse } from 'msw';
import {
  defaultProductsPagination,
  sampleBrands,
  sampleCategories,
  samplePetTypes,
  samplePlatformBanners,
  samplePlatformSettings,
  sampleProductCard,
  sampleProductDetail,
  sampleProductReview,
  sampleStore,
  sampleStoreReview,
  sampleStoreReviewSummary,
} from './fixtures/catalog';
import { sampleCart, sampleEmptyCart } from './fixtures/cart';
import { sampleSearchRecoverySuggestions, sampleSearchSuggestionsPayload } from './fixtures/search';
import {
  sampleOrder,
  samplePendingPayment,
  samplePromotionValidation,
  sampleSavedAddress,
  sampleShippingOption,
  sampleStorePromotion,
  samplePlatformPromotion,
} from './fixtures/checkout';
import {
  sampleFavorite,
  sampleMyReview,
  samplePaymentMethod,
  sampleReviewableItem,
} from './fixtures/account';
import { sampleOrderTracking } from './fixtures/order-tracking';

/** Shared approved tag fixtures for MSW and taxonomy filter tests. */
export const sampleApprovedTags = [
  {
    __typename: 'TagType' as const,
    id: 'tag-grain-free-id',
    name: 'Grain Free',
    slug: 'tag-grain-free',
  },
  {
    __typename: 'TagType' as const,
    id: 'tag-organic-id',
    name: 'Organic',
    slug: 'tag-organic',
  },
];

/**
 * Default MSW handlers for Vitest. Phase-specific handlers are added per test
 * via `server.use()` or extended in feature-scoped handler modules.
 */

/** Default guest session for BFF hydrate in Vitest (SOPET-M-10 HttpOnly). */
export const TEST_GUEST_SESSION_ID = 'a1b2c3d4-e5f6-4789-a012-3456789abcde';

export const handlers = [
  http.get('/api/session', () => {
    return HttpResponse.json({ sessionId: TEST_GUEST_SESSION_ID });
  }),

  http.post('/api/session', async ({ request }) => {
    let preferred: string | undefined;
    try {
      const body = (await request.json()) as { action?: string; sessionId?: string };
      if (body.action === 'rotate') {
        return HttpResponse.json({ sessionId: TEST_GUEST_SESSION_ID });
      }
      preferred = body.sessionId;
    } catch {
      // ignore empty body
    }
    return HttpResponse.json({
      sessionId: preferred ?? TEST_GUEST_SESSION_ID,
    });
  }),

  graphql.query('Me', () => {
    return HttpResponse.json({
      data: {
        me: {
          customer: null,
        },
      },
    });
  }),

  graphql.query('Products', () => {
    return HttpResponse.json({
      data: {
        products: {
          items: [sampleProductCard],
          pagination: defaultProductsPagination,
        },
      },
    });
  }),

  graphql.query('SearchSuggestions', () => {
    return HttpResponse.json({
      data: {
        searchSuggestions: sampleSearchSuggestionsPayload,
      },
    });
  }),

  graphql.query('SearchRecoverySuggestions', () => {
    return HttpResponse.json({
      data: {
        searchRecoverySuggestions: sampleSearchRecoverySuggestions,
      },
    });
  }),

  graphql.query('ProductBySlug', () => {
    return HttpResponse.json({
      data: { productBySlug: sampleProductDetail },
    });
  }),

  graphql.query('ProductByPath', () => {
    return HttpResponse.json({
      data: { productByPath: sampleProductDetail },
    });
  }),

  graphql.query('ProductById', () => {
    return HttpResponse.json({
      data: { product: sampleProductDetail },
    });
  }),

  graphql.query('ApprovedCategories', () => {
    return HttpResponse.json({
      data: { approvedCategories: sampleCategories },
    });
  }),

  graphql.query('ApprovedPetTypes', () => {
    return HttpResponse.json({
      data: { approvedPetTypes: samplePetTypes },
    });
  }),

  graphql.query('ApprovedBrands', () => {
    return HttpResponse.json({
      data: { approvedBrands: sampleBrands },
    });
  }),

  graphql.query('ApprovedTags', () => {
    return HttpResponse.json({
      data: { approvedTags: sampleApprovedTags },
    });
  }),

  graphql.query('StoreBySlug', () => {
    return HttpResponse.json({
      data: { storeBySlug: sampleStore },
    });
  }),

  graphql.query('ProductReviews', () => {
    return HttpResponse.json({
      data: { productReviews: [sampleProductReview] },
    });
  }),

  graphql.query('StoreReviews', () => {
    return HttpResponse.json({
      data: { storeReviews: [sampleStoreReview] },
    });
  }),

  graphql.query('StoreReviewSummary', () => {
    return HttpResponse.json({
      data: { storeReviewSummary: sampleStoreReviewSummary },
    });
  }),

  graphql.query('CustomerReviewableItems', () => {
    return HttpResponse.json({
      data: { customerReviewableItems: [sampleReviewableItem] },
    });
  }),

  graphql.query('MyReviews', () => {
    return HttpResponse.json({
      data: { myReviews: [sampleMyReview] },
    });
  }),

  graphql.mutation('CreateReview', () => {
    return HttpResponse.json({
      data: {
        createReview: {
          id: 'review-new',
          productId: sampleMyReview.productId,
          rating: 5,
          comment: 'Great',
          status: 'approved',
          createdAt: new Date().toISOString(),
          customerName: 'ลูกค้า',
        },
      },
    });
  }),

  graphql.query('PlatformBanners', () => {
    return HttpResponse.json({
      data: { platformBanners: samplePlatformBanners },
    });
  }),

  graphql.query('PlatformAds', () => {
    return HttpResponse.json({
      data: { platformAds: [] },
    });
  }),

  graphql.query('PlatformSponsors', () => {
    return HttpResponse.json({
      data: { platformSponsors: [] },
    });
  }),

  graphql.query('PlatformSettings', () => {
    return HttpResponse.json({
      data: { platformSettings: samplePlatformSettings },
    });
  }),

  graphql.query('Cart', () => {
    return HttpResponse.json({
      data: { cart: sampleEmptyCart },
    });
  }),

  graphql.mutation('AddToCart', () => {
    return HttpResponse.json({
      data: { addToCart: sampleCart },
    });
  }),

  graphql.mutation('UpdateCartItem', () => {
    return HttpResponse.json({
      data: { updateCartItem: sampleCart },
    });
  }),

  graphql.mutation('RemoveCartItem', () => {
    return HttpResponse.json({
      data: { removeCartItem: sampleEmptyCart },
    });
  }),

  graphql.mutation('MergeCart', () => {
    return HttpResponse.json({
      data: { mergeCart: sampleCart },
    });
  }),

  graphql.query('Addresses', () => {
    return HttpResponse.json({
      data: { addresses: [] },
    });
  }),

  graphql.mutation('CreateAddress', () => {
    return HttpResponse.json({
      data: { createAddress: sampleSavedAddress },
    });
  }),

  graphql.mutation('UpdateAddress', () => {
    return HttpResponse.json({
      data: { updateAddress: sampleSavedAddress },
    });
  }),

  graphql.mutation('DeleteAddress', () => {
    return HttpResponse.json({
      data: { deleteAddress: true },
    });
  }),

  graphql.mutation('SetDefaultAddress', () => {
    return HttpResponse.json({
      data: { setDefaultAddress: sampleSavedAddress },
    });
  }),

  graphql.query('StoreShippingOptions', () => {
    return HttpResponse.json({
      data: { storeShippingOptions: [sampleShippingOption] },
    });
  }),

  graphql.query('ValidatePromotion', () => {
    return HttpResponse.json({
      data: { validatePromotion: samplePromotionValidation },
    });
  }),

  graphql.query('ValidatePromotions', () => {
    return HttpResponse.json({
      data: {
        validatePromotions: {
          __typename: 'ValidatePromotionsResult',
          items: [
            {
              __typename: 'PromotionEligibilityResult',
              id: 'promo-platform-1',
              code: 'SAVE10',
              name: samplePromotionValidation.name,
              eligible: true,
              ineligibilityReason: null,
              discountAmount: samplePromotionValidation.discountAmount,
              freeUnits: 0,
            },
          ],
        },
      },
    });
  }),

  graphql.query('ActiveStorePromotions', () => {
    return HttpResponse.json({
      data: { activeStorePromotions: [sampleStorePromotion] },
    });
  }),

  graphql.query('ActivePlatformPromotions', () => {
    return HttpResponse.json({
      data: { activePlatformPromotions: [samplePlatformPromotion] },
    });
  }),

  graphql.mutation('CreateOrder', () => {
    return HttpResponse.json({
      data: { createOrder: sampleOrder },
    });
  }),

  graphql.mutation('CreatePayment', () => {
    return HttpResponse.json({
      data: { createPayment: samplePendingPayment },
    });
  }),

  graphql.query('Payment', () => {
    return HttpResponse.json({
      data: { payment: samplePendingPayment },
    });
  }),

  graphql.query('PaymentByOrderId', () => {
    return HttpResponse.json({
      data: { paymentByOrderId: samplePendingPayment },
    });
  }),

  graphql.query('BankTransferDetails', () => {
    // Off by default until admin configures SOPET bank account.
    return HttpResponse.json({
      data: { bankTransferDetails: null },
    });
  }),

  graphql.query('Order', ({ variables }) => {
    return HttpResponse.json({
      data: {
        order: {
          ...sampleOrder,
          id: variables.id ?? sampleOrder.id,
        },
      },
    });
  }),

  graphql.query('OrderTracking', ({ variables }) => {
    const phoneLast4 = typeof variables.phoneLast4 === 'string' ? variables.phoneLast4 : '';
    if (!/^\d{4}$/.test(phoneLast4)) {
      return HttpResponse.json({
        errors: [
          {
            message: 'Order not found',
            extensions: { code: 'ORDER_NOT_FOUND' },
          },
        ],
      });
    }

    return HttpResponse.json({
      data: {
        orderTracking: {
          ...sampleOrderTracking,
          orderNumber:
            typeof variables.orderNumber === 'string'
              ? variables.orderNumber
              : sampleOrderTracking.orderNumber,
        },
      },
    });
  }),

  graphql.query('Orders', ({ variables }) => {
    const page = variables?.page ?? 1;
    const limit = variables?.limit ?? 10;

    return HttpResponse.json({
      data: {
        orders: {
          items: [sampleOrder],
          pagination: {
            page,
            limit,
            total: 1,
            totalPages: 1,
          },
        },
      },
    });
  }),

  graphql.query('Favorites', () => {
    return HttpResponse.json({
      data: { favorites: [sampleFavorite] },
    });
  }),

  graphql.query('PaymentMethods', () => {
    return HttpResponse.json({
      data: { paymentMethods: [samplePaymentMethod] },
    });
  }),

  graphql.mutation('UpdateProfile', () => {
    return HttpResponse.json({
      data: {
        updateProfile: {
          id: 'cust-1',
          phone: '0812345678',
          email: 'user@example.com',
          fullName: 'สมชาย ใจดี',
          marketingEmailOptIn: false,
        },
      },
    });
  }),
];
