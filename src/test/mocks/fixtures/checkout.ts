export const CHECKOUT_STORE_ID = 'c880a541-d7d9-4566-a4a8-73c27e68d2e3';
export const CHECKOUT_PAYMENT_ID = 'payment-checkout-1';
/** New payment id returned after same-order recovery supersede (backend-task-03). */
export const CHECKOUT_RETRY_PAYMENT_ID = 'payment-checkout-retry-2';
export const CHECKOUT_ORDER_ID = 'order-checkout-1';

export const sampleSavedAddress2 = {
  __typename: 'SavedAddressType' as const,
  id: 'addr-2',
  fullName: 'สมหญิง รักสัตว์',
  phone: '0898765432',
  addressLine1: '456 ถนนพระราม 4',
  addressLine2: null,
  amphoe: 'ปทุมวัน',
  tumbon: 'ลุมพินี',
  province: 'กรุงเทพมหานคร',
  postalCode: '10330',
  label: 'ออฟฟิศ',
  isDefault: false,
};

export const sampleSavedAddress = {
  __typename: 'SavedAddressType' as const,
  id: 'addr-1',
  fullName: 'สมชาย ใจดี',
  phone: '0812345678',
  addressLine1: '123 ถนนสุขุมวิท',
  addressLine2: null,
  amphoe: 'วัฒนา',
  tumbon: 'คลองตัน',
  province: 'กรุงเทพมหานคร',
  postalCode: '10110',
  label: 'บ้าน',
  isDefault: true,
};

export const sampleShippingOption = {
  __typename: 'StoreShippingOptionType' as const,
  id: 'ship-opt-1',
  storeId: CHECKOUT_STORE_ID,
  name: 'จัดส่งมาตรฐาน',
  description: '3-5 วันทำการ',
  price: 50,
  isActive: true,
  sortOrder: 1,
  providerId: null,
};

export const sampleStorePromotion = {
  __typename: 'PromotionType' as const,
  id: 'promo-store-1',
  code: 'STORE150',
  name: 'ลด 150 บาท',
  description: null,
  type: 'fixed_amount',
  discountValue: 150,
  minPurchaseAmount: null,
  maxDiscountAmount: null,
  expiresAt: '2027-05-24T00:00:00.000Z',
  scope: 'store',
  storeId: CHECKOUT_STORE_ID,
  autoApply: false,
  priority: 0,
  conditions: null,
};

export const samplePlatformPromotion = {
  __typename: 'PromotionType' as const,
  id: 'promo-platform-1',
  code: 'SAVE10',
  name: '5.5 Payday',
  description: 'ลดเพิ่ม ฿50 ทั้งออเดอร์',
  type: 'fixed_amount',
  discountValue: 50,
  minPurchaseAmount: null,
  maxDiscountAmount: null,
  expiresAt: '2027-05-24T00:00:00.000Z',
  scope: 'platform',
  storeId: null,
  autoApply: false,
  priority: 0,
  conditions: null,
};

export const samplePromotionValidation = {
  __typename: 'PromotionValidationResult' as const,
  code: 'SAVE10',
  name: 'ลด 10 บาท',
  type: 'fixed_amount',
  discountAmount: 10,
  ineligibilityReason: null as string | null,
  freeUnits: null as number | null,
};

export const sampleOrder = {
  __typename: 'OrderType' as const,
  id: CHECKOUT_ORDER_ID,
  orderNumber: 'ORD-1001',
  status: 'pending_payment',
  createdAt: '2026-07-06T10:00:00.000Z',
  paymentMethod: 'promptpay',
  subtotal: 500,
  shippingFee: 50,
  discountAmount: 10,
  total: 540,
  guestEmail: null,
  guestName: null,
  guestPhone: null,
  guestPayToken: null,
  items: [
    {
      __typename: 'OrderItemType' as const,
      id: 'order-item-1',
      variantId: 'variant-1',
      storeId: CHECKOUT_STORE_ID,
      productName: 'Premium Dog Food 5kg',
      quantity: 1,
      unitPrice: 500,
      subtotal: 500,
      fulfillmentStatus: 'pending',
      variantOptions: null,
    },
  ],
  storeShippings: [
    {
      __typename: 'OrderStoreShippingType' as const,
      storeId: CHECKOUT_STORE_ID,
      optionName: 'จัดส่งมาตรฐาน',
      shippingFee: 50,
    },
  ],
  shippingAddress: {
    __typename: 'OrderShippingAddressType' as const,
    fullName: sampleSavedAddress.fullName,
    phone: sampleSavedAddress.phone,
    addressLine1: sampleSavedAddress.addressLine1,
    addressLine2: sampleSavedAddress.addressLine2,
    amphoe: sampleSavedAddress.amphoe,
    tumbon: sampleSavedAddress.tumbon,
    province: sampleSavedAddress.province,
    postalCode: sampleSavedAddress.postalCode,
  },
};

export const samplePendingPayment = {
  __typename: 'PaymentType' as const,
  id: CHECKOUT_PAYMENT_ID,
  orderId: CHECKOUT_ORDER_ID,
  orderNumber: 'ORD-TEST-0001',
  orderStatus: 'pending_payment' as string | null,
  amount: 540,
  currency: 'THB',
  status: 'pending',
  paymentMethod: 'promptpay',
  authorizeUri: null,
  qrCodeImage: null,
  qrCodeUrl: 'https://example.com/qr.png',
  expiresAt: '2030-01-01T00:00:00.000Z',
  failureCode: null as string | null,
};

export const samplePaidPayment = {
  ...samplePendingPayment,
  status: 'paid',
  orderStatus: 'paid',
};

/** Pending card payment after createPayment recovery (new id ≠ superseded pending). */
export const sampleRetryPendingPayment = {
  ...samplePendingPayment,
  id: CHECKOUT_RETRY_PAYMENT_ID,
  qrCodeImage: null,
  qrCodeUrl: null,
  authorizeUri: 'https://pay.omise.co/offsites/ofsp_retry/pay',
  paymentMethod: 'credit_card',
  expiresAt: null,
};
