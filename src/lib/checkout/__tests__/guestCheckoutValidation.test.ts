import { describe, expect, it } from 'vitest';
import { CATALOG_PRODUCT_ID, CATALOG_STORE_ID } from '@/test/mocks/fixtures/catalog';
import { sampleCart, sampleCartItem } from '@/test/mocks/fixtures/cart';
import type { CartQuery } from '@/lib/graphql/generated/graphql';
import {
  getCustomerContactPrefill,
  toCreateOrderInput,
  validateAddressManagementShippingForm,
  validateAuthInlineShippingForm,
  validateGuestCheckoutForm,
  type CreateOrderCheckoutContext,
  type GuestCheckoutFormState,
} from '@/lib/checkout/guestCheckoutValidation';

const SHIPPING_OPTION_ID = 'a1b2c3d4-e5f6-4789-a012-3456789abcde';
const SAVED_ADDRESS_ID = 'b2c3d4e5-f6a7-4890-b123-456789abcdef0';

const validGuestForm: GuestCheckoutFormState = {
  contactPhone: '0812345678',
  recipientFullName: 'Somchai',
  recipientPhone: '0812345678',
  address: '123 Sukhumvit',
  subDistrict: 'Khlong Toei Nuea',
  district: 'Khlong Toei',
  province: 'Bangkok',
  postalCode: '10110',
};

const guestCheckoutContext: CreateOrderCheckoutContext = {
  isAuthenticated: false,
  shippingByStoreId: {
    [CATALOG_STORE_ID]: { shippingOptionId: SHIPPING_OPTION_ID },
  },
  selectedAddressId: null,
  platformPromotionCodes: [],
  storePromotionCodes: [],
  paymentMethod: 'promptpay',
};

const authenticatedCheckoutContext: CreateOrderCheckoutContext = {
  isAuthenticated: true,
  shippingByStoreId: {
    [CATALOG_STORE_ID]: { shippingOptionId: SHIPPING_OPTION_ID },
  },
  selectedAddressId: SAVED_ADDRESS_ID,
  platformPromotionCodes: ['SAVE10'],
  storePromotionCodes: [],
  paymentMethod: 'promptpay',
};

describe('getCustomerContactPrefill', () => {
  it('normalizes customer phone to local digits and trims email', () => {
    expect(
      getCustomerContactPrefill({
        phone: '+66812345678',
        email: '  user@example.com  ',
      }),
    ).toEqual({
      contactPhone: '0812345678',
      email: 'user@example.com',
    });
  });

  it('returns empty strings when customer contact fields are missing', () => {
    expect(getCustomerContactPrefill(null)).toEqual({
      contactPhone: '',
      email: '',
    });
  });
});

describe('validateGuestCheckoutForm', () => {
  it('returns a Thai error when guestPhone is missing', () => {
    const result = validateGuestCheckoutForm({
      ...validGuestForm,
      contactPhone: '',
    });

    expect(result.valid).toBe(false);
    expect(result.errors.guestPhone).toBe('กรุณากรอกเบอร์โทรศัพท์ของคุณ');
  });

  it('returns a Thai error when guestPhone format is invalid', () => {
    const result = validateGuestCheckoutForm({
      ...validGuestForm,
      contactPhone: '12345',
    });

    expect(result.valid).toBe(false);
    expect(result.errors.guestPhone).toBe('กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง');
  });

  it('returns a Thai error when optional email is incomplete (abc@)', () => {
    const result = validateGuestCheckoutForm({
      ...validGuestForm,
      email: 'abc@',
    });

    expect(result.valid).toBe(false);
    expect(result.errors.email).toBe('รูปแบบอีเมลไม่ถูกต้อง');
  });

  it('returns a Thai error when optional email domain has no TLD (a@b)', () => {
    const result = validateGuestCheckoutForm({
      ...validGuestForm,
      email: 'a@b',
    });

    expect(result.valid).toBe(false);
    expect(result.errors.email).toBe('รูปแบบอีเมลไม่ถูกต้อง');
  });

  it('returns a Thai error when optional email exceeds 254 characters', () => {
    const longEmail = `${'a'.repeat(243)}@example.com`;

    expect(longEmail.length).toBeGreaterThan(254);

    const result = validateGuestCheckoutForm({
      ...validGuestForm,
      email: longEmail,
    });

    expect(result.valid).toBe(false);
    expect(result.errors.email).toBe('รูปแบบอีเมลไม่ถูกต้อง');
  });

  it('returns a Thai error when optional email contains angle brackets (XSS-like)', () => {
    const result = validateGuestCheckoutForm({
      ...validGuestForm,
      email: '<script>@evil.com',
    });

    expect(result.valid).toBe(false);
    expect(result.errors.email).toBe('รูปแบบอีเมลไม่ถูกต้อง');
  });

  it('returns a Thai error when optional email contains Thai script (userก@gmail.com)', () => {
    const result = validateGuestCheckoutForm({
      ...validGuestForm,
      email: 'userก@gmail.com',
    });

    expect(result.valid).toBe(false);
    expect(result.errors.email).toBe('รูปแบบอีเมลไม่ถูกต้อง');
  });

  it('returns a Thai error when optional email is Thai-only local part (ทดสอบ@gmail.com)', () => {
    const result = validateGuestCheckoutForm({
      ...validGuestForm,
      email: 'ทดสอบ@gmail.com',
    });

    expect(result.valid).toBe(false);
    expect(result.errors.email).toBe('รูปแบบอีเมลไม่ถูกต้อง');
  });

  it('passes when optional email is ASCII or omitted', () => {
    expect(validateGuestCheckoutForm(validGuestForm).valid).toBe(true);
    expect(
      validateGuestCheckoutForm({
        ...validGuestForm,
        email: 'user@example.com',
      }).valid,
    ).toBe(true);
  });
});

describe('validateAddressManagementShippingForm', () => {
  it('passes when shipping fields are valid even if contact phone is empty', () => {
    const result = validateAddressManagementShippingForm({
      ...validGuestForm,
      contactPhone: '',
    });

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual({});
  });

  it('returns a Thai error when recipient name is missing', () => {
    const result = validateAddressManagementShippingForm({
      ...validGuestForm,
      contactPhone: '',
      recipientFullName: '',
    });

    expect(result.valid).toBe(false);
    expect(result.errors.recipientName).toBe('กรุณากรอกชื่อ / นามสกุล (ผู้รับสินค้า)');
  });
});

describe('validateAuthInlineShippingForm', () => {
  it('returns a Thai error when contact phone is missing', () => {
    const result = validateAuthInlineShippingForm({
      ...validGuestForm,
      contactPhone: '',
    });

    expect(result.valid).toBe(false);
    expect(result.errors.guestPhone).toBe('กรุณากรอกเบอร์โทรศัพท์ของคุณ');
  });

  it('returns a Thai error when contact phone has only 9 digits', () => {
    const result = validateAuthInlineShippingForm({
      ...validGuestForm,
      contactPhone: '081234567',
    });

    expect(result.valid).toBe(false);
    expect(result.errors.guestPhone).toBe('กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง');
  });

  it('returns a Thai error when contact phone is not a mobile prefix (1912345678)', () => {
    const result = validateAuthInlineShippingForm({
      ...validGuestForm,
      contactPhone: '1912345678',
    });

    expect(result.valid).toBe(false);
    expect(result.errors.guestPhone).toBe('กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง');
  });

  it('passes when contact phone and shipping fields are valid', () => {
    const result = validateAuthInlineShippingForm(validGuestForm);

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual({});
  });
});

describe('toCreateOrderInput', () => {
  it('maps a valid guest payload to CreateOrderInput', () => {
    const input = toCreateOrderInput(validGuestForm, sampleCart, guestCheckoutContext);

    expect(input).toEqual({
      cartItemIds: [sampleCartItem.id],
      guestPhone: '0812345678',
      guestName: 'Somchai',
      items: [
        {
          productId: CATALOG_PRODUCT_ID,
          variantId: sampleCartItem.variantId,
          quantity: sampleCartItem.quantity,
          price: sampleCartItem.productVariant?.price,
        },
      ],
      paymentMethod: 'promptpay',
      shippingAddress: {
        recipientName: 'Somchai',
        recipientPhone: '0812345678',
        addressLine1: '123 Sukhumvit',
        tumbon: 'Khlong Toei Nuea',
        amphoe: 'Khlong Toei',
        province: 'Bangkok',
        postalCode: '10110',
      },
      storeShipping: [
        {
          storeId: CATALOG_STORE_ID,
          shippingOptionId: SHIPPING_OPTION_ID,
        },
      ],
    });
  });

  it('omits guest fields and uses savedAddressId for authenticated checkout', () => {
    const input = toCreateOrderInput(null, sampleCart, authenticatedCheckoutContext);

    expect(input.guestPhone).toBeUndefined();
    expect(input.guestName).toBeUndefined();
    expect(input.guestEmail).toBeUndefined();
    expect(input.shippingAddress).toBeUndefined();
    expect(input.savedAddressId).toBe(SAVED_ADDRESS_ID);
    expect(input.platformPromotionCodes).toEqual(['SAVE10']);
    expect(input.cartItemIds).toEqual([sampleCartItem.id]);
    expect(input.items).toHaveLength(1);
    expect(input.storeShipping).toEqual([
      {
        storeId: CATALOG_STORE_ID,
        shippingOptionId: SHIPPING_OPTION_ID,
      },
    ]);
  });

  it('includes guestEmail for authenticated checkout with a saved address', () => {
    const input = toCreateOrderInput(
      { ...validGuestForm, email: '  auth@example.com  ' },
      sampleCart,
      authenticatedCheckoutContext,
    );

    expect(input.savedAddressId).toBe(SAVED_ADDRESS_ID);
    expect(input.guestEmail).toBe('auth@example.com');
    expect(input.guestPhone).toBeUndefined();
    expect(input.shippingAddress).toBeUndefined();
  });

  it('includes guestEmail for guest checkout', () => {
    const input = toCreateOrderInput(
      { ...validGuestForm, email: 'guest@example.com' },
      sampleCart,
      guestCheckoutContext,
    );

    expect(input.guestEmail).toBe('guest@example.com');
    expect(input.guestPhone).toBe('0812345678');
  });

  it('uses one-time shippingAddress for authenticated checkout without saved address (SF-CHK-044)', () => {
    const input = toCreateOrderInput(validGuestForm, sampleCart, {
      ...authenticatedCheckoutContext,
      selectedAddressId: null,
    });

    expect(input.savedAddressId).toBeUndefined();
    expect(input.shippingAddress).toEqual(expect.objectContaining({ recipientName: 'Somchai' }));
    expect(input.guestPhone).toBeUndefined();
  });

  it('omits cartItemIds for buy-now checkout so the cart is not mutated', () => {
    const input = toCreateOrderInput(
      validGuestForm,
      { items: sampleCart.items, includeCartItemIds: false },
      guestCheckoutContext,
    );

    expect(input.cartItemIds).toBeUndefined();
    expect(input.items).toHaveLength(1);
  });

  it('maps storeShipping for every store in shippingByStoreId', () => {
    const secondStoreId = 'd3c4b5a6-7890-4abc-def1-234567890abc';
    const secondShippingOptionId = 'e4d5c6b7-8901-4bcd-ef12-345678901bcd';

    const multiStoreCart: CartQuery['cart'] = {
      ...sampleCart,
      items: [
        sampleCartItem,
        {
          ...sampleCartItem,
          id: 'cart-item-2',
          productVariant: sampleCartItem.productVariant
            ? {
                ...sampleCartItem.productVariant,
                product: sampleCartItem.productVariant.product
                  ? {
                      ...sampleCartItem.productVariant.product,
                      storeId: secondStoreId,
                    }
                  : null,
              }
            : null,
        },
      ],
    };

    const input = toCreateOrderInput(validGuestForm, multiStoreCart, {
      ...guestCheckoutContext,
      shippingByStoreId: {
        [CATALOG_STORE_ID]: { shippingOptionId: SHIPPING_OPTION_ID },
        [secondStoreId]: { shippingOptionId: secondShippingOptionId },
      },
    });

    expect(input.storeShipping).toEqual(
      expect.arrayContaining([
        { storeId: CATALOG_STORE_ID, shippingOptionId: SHIPPING_OPTION_ID },
        { storeId: secondStoreId, shippingOptionId: secondShippingOptionId },
      ]),
    );
    expect(input.storeShipping).toHaveLength(2);
  });
});
