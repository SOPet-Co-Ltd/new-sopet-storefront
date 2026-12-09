import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { graphql, HttpResponse } from 'msw';
import { createApolloTestWrapper } from '@/test/createApolloTestWrapper';
import { useCheckout } from '@/lib/hooks/useCheckout';
import { server } from '@/test/mocks/server';
import { CATALOG_STORE_ID } from '@/test/mocks/fixtures/catalog';
import { sampleCart } from '@/test/mocks/fixtures/cart';
import {
  CHECKOUT_ORDER_ID,
  CHECKOUT_PAYMENT_ID,
  sampleOrder,
  samplePendingPayment,
  samplePromotionValidation,
} from '@/test/mocks/fixtures/checkout';
import {
  createSubmitCheckoutGuard,
  submitCheckout,
  SubmitCheckoutError,
  type SubmitCheckoutParams,
} from '@/lib/checkout/submitCheckout';
import type { GuestCheckoutFormState } from '@/lib/checkout/guestCheckoutValidation';
import {
  GUEST_CHECKOUT_REMEMBER_KEY,
  loadGuestCheckoutRemember,
} from '@/lib/checkout/guestCheckoutRemember';

function createLocalStorageMock() {
  const store = new Map<string, string>();
  return {
    getItem: vi.fn((key: string) => store.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store.set(key, value);
    }),
    removeItem: vi.fn((key: string) => {
      store.delete(key);
    }),
    clear: vi.fn(() => {
      store.clear();
    }),
  };
}

const SHIPPING_OPTION_ID = 'a1b2c3d4-e5f6-4789-a012-3456789abcde';

const guestForm: GuestCheckoutFormState = {
  contactPhone: '0812345678',
  recipientFullName: 'Somchai',
  recipientPhone: '0812345678',
  address: '123 Sukhumvit',
  district: 'Khlong Toei',
  province: 'Bangkok',
  postalCode: '10110',
};

function createCheckoutHook(overrides?: Partial<SubmitCheckoutParams['checkoutHook']>) {
  return {
    validatePromotion: vi.fn().mockResolvedValue(samplePromotionValidation),
    createOrder: vi.fn().mockResolvedValue(sampleOrder),
    createPayment: vi.fn().mockResolvedValue(samplePendingPayment),
    ...overrides,
  };
}

function createSubmitParams(overrides?: Partial<SubmitCheckoutParams>): SubmitCheckoutParams {
  return {
    step: 'review',
    checkoutContext: {
      isAuthenticated: false,
      shippingByStoreId: {
        [CATALOG_STORE_ID]: { shippingOptionId: SHIPPING_OPTION_ID },
      },
      selectedAddressId: null,
      platformPromotionCodes: [],
      storePromotionCodes: [],
      paymentMethod: 'promptpay',
    },
    cart: sampleCart,
    guestForm,
    subtotal: 890,
    payableTotalThb: 890,
    checkoutHook: createCheckoutHook(),
    ...overrides,
  };
}

describe('submitCheckout', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createLocalStorageMock());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('blocks createOrder when step is shipping', async () => {
    const checkoutHook = createCheckoutHook();
    const params = createSubmitParams({ step: 'shipping', checkoutHook });

    await expect(submitCheckout(params)).rejects.toMatchObject({
      code: 'invalid_step',
    });

    expect(checkoutHook.createOrder).not.toHaveBeenCalled();
    expect(checkoutHook.createPayment).not.toHaveBeenCalled();
  });

  it('blocks createOrder when step is payment', async () => {
    const checkoutHook = createCheckoutHook();
    const params = createSubmitParams({ step: 'payment', checkoutHook });

    await expect(submitCheckout(params)).rejects.toMatchObject({
      code: 'invalid_step',
    });

    expect(checkoutHook.createOrder).not.toHaveBeenCalled();
  });

  it('blocks createOrder and createPayment when guest email contains Thai script', async () => {
    const checkoutHook = createCheckoutHook();
    const params = createSubmitParams({
      checkoutHook,
      guestForm: { ...guestForm, email: 'ทดสอบ@gmail.com' },
    });

    await expect(submitCheckout(params)).rejects.toMatchObject({
      code: 'order_failed',
      message: 'รูปแบบอีเมลไม่ถูกต้อง',
    });

    expect(checkoutHook.createOrder).not.toHaveBeenCalled();
    expect(checkoutHook.createPayment).not.toHaveBeenCalled();
  });

  it('runs validatePromotion, createOrder, and createPayment in order on review step', async () => {
    const validatePromotion = vi.fn().mockResolvedValue(samplePromotionValidation);
    const createOrder = vi.fn().mockResolvedValue(sampleOrder);
    const createPayment = vi.fn().mockResolvedValue(samplePendingPayment);
    const callOrder: string[] = [];

    validatePromotion.mockImplementation(async () => {
      callOrder.push('validatePromotion');
      return samplePromotionValidation;
    });
    createOrder.mockImplementation(async () => {
      callOrder.push('createOrder');
      return sampleOrder;
    });
    createPayment.mockImplementation(async () => {
      callOrder.push('createPayment');
      return samplePendingPayment;
    });

    const params = createSubmitParams({
      checkoutContext: {
        isAuthenticated: false,
        shippingByStoreId: {
          [CATALOG_STORE_ID]: { shippingOptionId: SHIPPING_OPTION_ID },
        },
        selectedAddressId: null,
        platformPromotionCodes: ['SAVE10'],
        storePromotionCodes: [],
        paymentMethod: 'promptpay',
      },
      checkoutHook: {
        validatePromotion,
        createOrder,
        createPayment,
      },
    });

    const result = await submitCheckout(params, createSubmitCheckoutGuard());

    expect(callOrder).toEqual(['validatePromotion', 'createOrder', 'createPayment']);
    expect(validatePromotion).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'SAVE10',
        subtotal: 890,
        lines: expect.arrayContaining([
          expect.objectContaining({
            productId: expect.any(String),
            quantity: expect.any(Number),
            unitPrice: expect.any(Number),
          }),
        ]),
      }),
    );
    expect(createOrder).toHaveBeenCalledTimes(1);
    expect(createPayment).toHaveBeenCalledWith({
      orderId: CHECKOUT_ORDER_ID,
      paymentMethod: 'promptpay',
      currency: 'THB',
    });
    expect(result).toEqual({
      redirectPath: `/payment/${CHECKOUT_PAYMENT_ID}`,
      paymentId: CHECKOUT_PAYMENT_ID,
      orderId: CHECKOUT_ORDER_ID,
      orderNumber: 'ORD-1001',
    });
  });

  it('persists guestPayToken to sessionStorage and passes it to createPayment', async () => {
    const createPayment = vi.fn().mockResolvedValue(samplePendingPayment);
    const guestToken = 'a'.repeat(64);
    const createOrder = vi.fn().mockResolvedValue({
      ...sampleOrder,
      guestPayToken: guestToken,
    });

    await submitCheckout(
      createSubmitParams({
        checkoutHook: createCheckoutHook({ createOrder, createPayment }),
      }),
      createSubmitCheckoutGuard(),
    );

    expect(sessionStorage.getItem(`sopet_guest_pay:${CHECKOUT_ORDER_ID}`)).toBe(guestToken);
    expect(sessionStorage.getItem(`sopet_guest_pay:${CHECKOUT_PAYMENT_ID}`)).toBe(guestToken);
    expect(createPayment).toHaveBeenCalledWith(
      expect.objectContaining({
        orderId: CHECKOUT_ORDER_ID,
        guestPayToken: guestToken,
      }),
    );
  });

  it('skips validatePromotion when no promotion code is set', async () => {
    const checkoutHook = createCheckoutHook();

    await submitCheckout(createSubmitParams({ checkoutHook }), createSubmitCheckoutGuard());

    expect(checkoutHook.validatePromotion).not.toHaveBeenCalled();
    expect(checkoutHook.createOrder).toHaveBeenCalledTimes(1);
    expect(checkoutHook.createPayment).toHaveBeenCalledTimes(1);
  });

  it('does not call createOrder when a store coupon was already used by this phone', async () => {
    const checkoutHook = createCheckoutHook({
      validatePromotion: vi.fn().mockResolvedValue({
        ...samplePromotionValidation,
        code: 'ONCE',
        ineligibilityReason: 'PROMOTION_CUSTOMER_LIMIT',
        discountAmount: 0,
      }),
    });

    const params = createSubmitParams({
      checkoutHook,
      storePromotions: [
        {
          storeId: CATALOG_STORE_ID,
          code: 'ONCE',
          subtotal: 890,
          shippingFee: 0,
          lines: [],
        },
      ],
    });

    await expect(submitCheckout(params)).rejects.toMatchObject({
      code: 'promotion_invalid',
      message: 'คุณใช้โค้ดส่วนลดนี้ครบจำนวนครั้งแล้ว',
      promotion: { code: 'ONCE', storeId: CATALOG_STORE_ID },
    });
    expect(checkoutHook.createOrder).not.toHaveBeenCalled();
  });

  it('does not call createOrder when promotion validation fails', async () => {
    const checkoutHook = createCheckoutHook({
      validatePromotion: vi.fn().mockResolvedValue(undefined),
    });

    const params = createSubmitParams({
      checkoutContext: {
        isAuthenticated: false,
        shippingByStoreId: {
          [CATALOG_STORE_ID]: { shippingOptionId: SHIPPING_OPTION_ID },
        },
        selectedAddressId: null,
        platformPromotionCodes: ['INVALID'],
        storePromotionCodes: [],
        paymentMethod: 'promptpay',
      },
      checkoutHook,
    });

    await expect(submitCheckout(params)).rejects.toMatchObject({
      code: 'promotion_invalid',
    });

    expect(checkoutHook.createOrder).not.toHaveBeenCalled();
    expect(checkoutHook.createPayment).not.toHaveBeenCalled();
  });

  it('deduplicates rapid duplicate submit calls', async () => {
    let createOrderCalls = 0;
    const checkoutHook = createCheckoutHook({
      createOrder: vi.fn().mockImplementation(async () => {
        createOrderCalls += 1;
        await new Promise((resolve) => setTimeout(resolve, 50));
        return sampleOrder;
      }),
    });
    const guard = createSubmitCheckoutGuard();
    const params = createSubmitParams({ checkoutHook });

    const [first, second] = await Promise.all([
      submitCheckout(params, guard),
      submitCheckout(params, guard),
    ]);

    expect(createOrderCalls).toBe(1);
    expect(first.redirectPath).toBe(second.redirectPath);
  });

  it('deduplicates concurrent submits even when payment method changes mid-flight', async () => {
    let createOrderCalls = 0;
    const checkoutHook = createCheckoutHook({
      createOrder: vi.fn().mockImplementation(async () => {
        createOrderCalls += 1;
        await new Promise((resolve) => setTimeout(resolve, 50));
        return sampleOrder;
      }),
    });
    const guard = createSubmitCheckoutGuard();
    const promptPayParams = createSubmitParams({ checkoutHook });
    const cardParams = createSubmitParams({
      checkoutHook,
      checkoutContext: {
        ...promptPayParams.checkoutContext,
        paymentMethod: 'card',
      },
      cardToken: 'tokn_test_midflight',
    });

    const [first, second] = await Promise.all([
      submitCheckout(promptPayParams, guard),
      submitCheckout(cardParams, guard),
    ]);

    expect(createOrderCalls).toBe(1);
    expect(first.redirectPath).toBe(second.redirectPath);
  });

  it('passes cardToken and cardSecurityCodeCipher for card payments and skips it for COD', async () => {
    const createPayment = vi.fn().mockResolvedValue(samplePendingPayment);
    const cvvCipher = 'rsa:v1:cvv-cipher';
    const saveCardCipher = {
      cardCipher: 'rsa:v1:card-cipher',
      isDefault: true,
    };

    await submitCheckout(
      createSubmitParams({
        checkoutContext: {
          isAuthenticated: false,
          shippingByStoreId: {
            [CATALOG_STORE_ID]: { shippingOptionId: SHIPPING_OPTION_ID },
          },
          selectedAddressId: null,
          platformPromotionCodes: [],
          storePromotionCodes: [],
          paymentMethod: 'card',
        },
        cardToken: 'tokn_test_123',
        cardSecurityCodeCipher: cvvCipher,
        checkoutHook: createCheckoutHook({ createPayment }),
      }),
      createSubmitCheckoutGuard(),
    );

    expect(createPayment).toHaveBeenCalledWith(
      expect.objectContaining({
        paymentMethod: 'credit_card',
        cardToken: 'tokn_test_123',
        cardSecurityCodeCipher: cvvCipher,
      }),
    );
    expect(JSON.stringify(createPayment.mock.calls[0]?.[0])).not.toContain('4242424242424242');
    expect(createPayment).toHaveBeenCalledWith(
      expect.not.objectContaining({
        saveCard: expect.anything(),
      }),
    );

    createPayment.mockClear();

    await submitCheckout(
      createSubmitParams({
        checkoutContext: {
          isAuthenticated: true,
          shippingByStoreId: {
            [CATALOG_STORE_ID]: { shippingOptionId: SHIPPING_OPTION_ID },
          },
          selectedAddressId: 'addr-1',
          platformPromotionCodes: [],
          storePromotionCodes: [],
          paymentMethod: 'card',
        },
        cardToken: 'tokn_save_me',
        cardSecurityCodeCipher: cvvCipher,
        saveCard: saveCardCipher,
        checkoutHook: createCheckoutHook({ createPayment }),
      }),
      createSubmitCheckoutGuard(),
    );

    expect(createPayment).toHaveBeenCalledWith(
      expect.objectContaining({
        paymentMethod: 'credit_card',
        cardToken: 'tokn_save_me',
        cardSecurityCodeCipher: cvvCipher,
        saveCard: saveCardCipher,
      }),
    );
    expect(JSON.stringify(createPayment.mock.calls[0]?.[0])).not.toContain('4242424242424242');
    expect(createPayment).toHaveBeenCalledWith(
      expect.not.objectContaining({
        savedPaymentMethodId: expect.anything(),
      }),
    );

    createPayment.mockClear();

    await submitCheckout(
      createSubmitParams({
        checkoutContext: {
          isAuthenticated: false,
          shippingByStoreId: {
            [CATALOG_STORE_ID]: { shippingOptionId: SHIPPING_OPTION_ID },
          },
          selectedAddressId: null,
          platformPromotionCodes: [],
          storePromotionCodes: [],
          paymentMethod: 'cod',
        },
        cardToken: 'tokn_test_123',
        cardSecurityCodeCipher: cvvCipher,
        checkoutHook: createCheckoutHook({ createPayment }),
      }),
      createSubmitCheckoutGuard(),
    );

    expect(createPayment).toHaveBeenCalledWith(
      expect.not.objectContaining({
        cardToken: expect.anything(),
      }),
    );
    expect(createPayment).toHaveBeenCalledWith(
      expect.not.objectContaining({
        cardSecurityCodeCipher: expect.anything(),
      }),
    );

    createPayment.mockClear();

    await submitCheckout(
      createSubmitParams({
        checkoutContext: {
          isAuthenticated: false,
          shippingByStoreId: {
            [CATALOG_STORE_ID]: { shippingOptionId: SHIPPING_OPTION_ID },
          },
          selectedAddressId: null,
          platformPromotionCodes: [],
          storePromotionCodes: [],
          paymentMethod: 'card',
        },
        savedPaymentMethodId: 'saved-card-1',
        cardSecurityCodeCipher: 'rsa:v1:cvv-456',
        checkoutHook: createCheckoutHook({ createPayment }),
      }),
      createSubmitCheckoutGuard(),
    );

    expect(createPayment).toHaveBeenCalledWith(
      expect.objectContaining({
        paymentMethod: 'credit_card',
        savedPaymentMethodId: 'saved-card-1',
        cardSecurityCodeCipher: 'rsa:v1:cvv-456',
      }),
    );
  });

  it('throws SubmitCheckoutError for invalid step', async () => {
    await expect(submitCheckout(createSubmitParams({ step: 'shipping' }))).rejects.toBeInstanceOf(
      SubmitCheckoutError,
    );
  });

  it.each(['promptpay', 'bank_transfer'] as const)(
    'blocks submit before createOrder when payable total is ฿0 for %s (iss-0091)',
    async (paymentMethod) => {
      const createOrder = vi.fn();
      const createPayment = vi.fn();

      await expect(
        submitCheckout(
          createSubmitParams({
            payableTotalThb: 0,
            checkoutContext: {
              isAuthenticated: false,
              shippingByStoreId: {
                [CATALOG_STORE_ID]: { shippingOptionId: SHIPPING_OPTION_ID },
              },
              selectedAddressId: null,
              platformPromotionCodes: [],
              storePromotionCodes: [],
              paymentMethod,
            },
            checkoutHook: createCheckoutHook({ createOrder, createPayment }),
          }),
          createSubmitCheckoutGuard(),
        ),
      ).rejects.toMatchObject({
        code: 'order_failed',
        message: 'ไม่สามารถชำระเงินออนไลน์ได้เมื่อยอดชำระเป็น 0 บาท',
      });

      expect(createOrder).not.toHaveBeenCalled();
      expect(createPayment).not.toHaveBeenCalled();
    },
  );

  it('does not retry createOrder or call createPayment when ZERO_AMOUNT_NOT_CHARGEABLE (iss-0091)', async () => {
    const createOrder = vi.fn().mockRejectedValue({
      graphQLErrors: [
        {
          extensions: { code: 'ZERO_AMOUNT_NOT_CHARGEABLE' },
          message: 'ZERO_AMOUNT_NOT_CHARGEABLE',
        },
      ],
    });
    const createPayment = vi.fn().mockResolvedValue(samplePendingPayment);

    await expect(
      submitCheckout(
        createSubmitParams({
          checkoutHook: createCheckoutHook({ createOrder, createPayment }),
        }),
        createSubmitCheckoutGuard(),
      ),
    ).rejects.toMatchObject({
      code: 'order_failed',
      message: 'ไม่สามารถชำระเงินออนไลน์ได้เมื่อยอดชำระเป็น 0 บาท',
    });

    expect(createOrder).toHaveBeenCalledTimes(1);
    expect(createPayment).not.toHaveBeenCalled();
  });

  it('retries createOrder without promos when INSUFFICIENT_QTY is thrown (not order_failed)', async () => {
    const createOrder = vi
      .fn()
      .mockRejectedValueOnce({
        graphQLErrors: [{ extensions: { code: 'INSUFFICIENT_QTY' }, message: 'INSUFFICIENT_QTY' }],
      })
      .mockResolvedValueOnce(sampleOrder);
    const createPayment = vi.fn().mockResolvedValue(samplePendingPayment);

    const result = await submitCheckout(
      createSubmitParams({
        checkoutContext: {
          isAuthenticated: false,
          shippingByStoreId: {
            [CATALOG_STORE_ID]: { shippingOptionId: SHIPPING_OPTION_ID },
          },
          selectedAddressId: null,
          platformPromotionCodes: ['BXGY21'],
          storePromotionCodes: ['STOREBXGY'],
          paymentMethod: 'promptpay',
        },
        checkoutHook: createCheckoutHook({ createOrder, createPayment }),
      }),
      createSubmitCheckoutGuard(),
    );

    expect(createOrder).toHaveBeenCalledTimes(2);
    expect(createOrder.mock.calls[1][0]).toEqual(
      expect.objectContaining({
        platformPromotionCode: undefined,
        storePromotionCodes: undefined,
      }),
    );
    expect(createPayment).toHaveBeenCalledTimes(1);
    expect(result.orderId).toBe(sampleOrder.id);
  });

  it('maps SAVED_ADDRESS_NOT_FOUND to address_not_found without promo retry (AF-ADDR-14)', async () => {
    const createOrder = vi.fn().mockRejectedValue({
      graphQLErrors: [
        {
          extensions: { code: 'SAVED_ADDRESS_NOT_FOUND' },
          message: 'Saved address not found',
        },
      ],
    });

    await expect(
      submitCheckout(
        createSubmitParams({
          guestForm: null,
          checkoutContext: {
            isAuthenticated: true,
            shippingByStoreId: {
              [CATALOG_STORE_ID]: { shippingOptionId: SHIPPING_OPTION_ID },
            },
            selectedAddressId: 'deleted-addr',
            platformPromotionCodes: ['SAVE10'],
            storePromotionCodes: [],
            paymentMethod: 'promptpay',
          },
          checkoutHook: createCheckoutHook({ createOrder }),
        }),
        createSubmitCheckoutGuard(),
      ),
    ).rejects.toMatchObject({
      code: 'address_not_found',
      message: 'ไม่พบที่อยู่ที่บันทึกไว้',
    });

    expect(createOrder).toHaveBeenCalledTimes(1);
  });

  it('surfaces hard eligibility as order_failed without retry', async () => {
    const createOrder = vi.fn().mockRejectedValue({
      graphQLErrors: [{ extensions: { code: 'GUEST' }, message: 'Promotion not eligible: GUEST' }],
    });

    await expect(
      submitCheckout(
        createSubmitParams({
          checkoutContext: {
            isAuthenticated: false,
            shippingByStoreId: {
              [CATALOG_STORE_ID]: { shippingOptionId: SHIPPING_OPTION_ID },
            },
            selectedAddressId: null,
            platformPromotionCodes: ['NEWCUST'],
            storePromotionCodes: [],
            paymentMethod: 'promptpay',
          },
          checkoutHook: createCheckoutHook({ createOrder }),
        }),
      ),
    ).rejects.toMatchObject({ code: 'order_failed' });

    expect(createOrder).toHaveBeenCalledTimes(1);
  });

  it('maps PRICE_CHANGED to price_changed with Thai message (SF-CHK-114)', async () => {
    const createOrder = vi.fn().mockRejectedValue({
      graphQLErrors: [
        {
          extensions: { code: 'PRICE_CHANGED' },
          message: 'Product price changed since checkout started',
        },
      ],
    });

    await expect(
      submitCheckout(createSubmitParams({ checkoutHook: createCheckoutHook({ createOrder }) })),
    ).rejects.toMatchObject({
      code: 'price_changed',
      message: 'ราคาสินค้ามีการเปลี่ยนแปลง กรุณาตรวจสอบยอดรวมใหม่ก่อนชำระเงิน',
    });

    expect(createOrder).toHaveBeenCalledTimes(1);
  });

  it('maps CART_ITEMS_STALE to cart_stale with Thai message (SF-CHK-112)', async () => {
    const createOrder = vi.fn().mockRejectedValue({
      graphQLErrors: [
        {
          extensions: { code: 'CART_ITEMS_STALE' },
          message: 'One or more cart items are no longer in the cart',
        },
      ],
    });

    await expect(
      submitCheckout(createSubmitParams({ checkoutHook: createCheckoutHook({ createOrder }) })),
    ).rejects.toMatchObject({
      code: 'cart_stale',
      message: 'มีรายการถูกลบออกจากตะกร้าแล้ว กรุณาตรวจสอบสรุปคำสั่งซื้ออีกครั้ง',
    });

    expect(createOrder).toHaveBeenCalledTimes(1);
  });

  it('persists guest checkout form to localStorage after successful createOrder', async () => {
    await submitCheckout(createSubmitParams(), createSubmitCheckoutGuard());

    expect(loadGuestCheckoutRemember()).toEqual({
      v: 1,
      form: guestForm,
    });
    expect(localStorage.setItem).toHaveBeenCalledWith(
      GUEST_CHECKOUT_REMEMBER_KEY,
      expect.any(String),
    );
  });

  it('does not persist guest remember for authenticated checkout', async () => {
    await submitCheckout(
      createSubmitParams({
        guestForm: null,
        checkoutContext: {
          isAuthenticated: true,
          shippingByStoreId: {
            [CATALOG_STORE_ID]: { shippingOptionId: SHIPPING_OPTION_ID },
          },
          selectedAddressId: 'saved-address-1',
          platformPromotionCodes: [],
          storePromotionCodes: [],
          paymentMethod: 'promptpay',
        },
      }),
      createSubmitCheckoutGuard(),
    );

    expect(loadGuestCheckoutRemember()).toBeNull();
  });

  it('does not persist guest remember when createOrder fails', async () => {
    const checkoutHook = createCheckoutHook({
      createOrder: vi.fn().mockRejectedValue(new Error('order failed')),
    });

    await expect(
      submitCheckout(createSubmitParams({ checkoutHook }), createSubmitCheckoutGuard()),
    ).rejects.toMatchObject({ code: 'order_failed' });

    expect(loadGuestCheckoutRemember()).toBeNull();
  });
});

const createApolloWrapper = createApolloTestWrapper;

describe('submitCheckout MSW integration', () => {
  it('submits checkout end-to-end using useCheckout with MSW handlers', async () => {
    server.use(
      graphql.query('ValidatePromotion', ({ variables }) => {
        expect(variables).toMatchObject({
          input: { code: 'SAVE10', subtotal: 890 },
        });
        return HttpResponse.json({
          data: { validatePromotion: samplePromotionValidation },
        });
      }),
      graphql.mutation('CreateOrder', () =>
        HttpResponse.json({ data: { createOrder: sampleOrder } }),
      ),
      graphql.mutation('CreatePayment', () =>
        HttpResponse.json({ data: { createPayment: samplePendingPayment } }),
      ),
    );

    const { result } = renderHook(() => useCheckout(), {
      wrapper: createApolloWrapper(),
    });

    const params = createSubmitParams({
      checkoutContext: {
        isAuthenticated: false,
        shippingByStoreId: {
          [CATALOG_STORE_ID]: { shippingOptionId: SHIPPING_OPTION_ID },
        },
        selectedAddressId: null,
        platformPromotionCodes: ['SAVE10'],
        storePromotionCodes: [],
        paymentMethod: 'promptpay',
      },
      checkoutHook: {
        validatePromotion: result.current.validatePromotion,
        createOrder: result.current.createOrder,
        createPayment: result.current.createPayment,
      },
    });

    const submitResult = await submitCheckout(params, createSubmitCheckoutGuard());

    expect(submitResult).toEqual({
      redirectPath: `/payment/${CHECKOUT_PAYMENT_ID}`,
      paymentId: CHECKOUT_PAYMENT_ID,
      orderId: CHECKOUT_ORDER_ID,
      orderNumber: 'ORD-1001',
    });
  });
});
