import { describe, expect, it, vi } from 'vitest';
import {
  createCheckoutCardPaymentBridge,
  getCheckoutCardFieldErrors,
  prepareCardPayment,
  registerCheckoutCardPaymentBridge,
  SaveNewCardBeforePayError,
  validateCheckoutCardForm,
} from '@/components/molecules/CheckoutPaymentSelection/checkoutCardPaymentBridge';

describe('checkoutCardPaymentBridge inline validation', () => {
  const validForm = {
    cardNumber: '4242-4242-4242-4242',
    cardName: 'Test User',
    expiry: '12/30',
    cvv: '123',
  };

  it('flags invalid Luhn card number when complete', () => {
    const form = { ...validForm, cardNumber: '4242-4242-4242-4241' };
    expect(getCheckoutCardFieldErrors(form).cardNumber).toBe('หมายเลขบัตรไม่ถูกต้อง');
    expect(validateCheckoutCardForm(form)).toBe('หมายเลขบัตรไม่ถูกต้อง');
  });

  it('flags expired expiry when MM/YY is complete', () => {
    const form = { ...validForm, expiry: '01/20' };
    expect(getCheckoutCardFieldErrors(form).expiry).toBe('บัตรหมดอายุแล้ว กรุณาใช้บัตรอื่น');
    expect(validateCheckoutCardForm(form)).toBe('บัตรหมดอายุแล้ว กรุณาใช้บัตรอื่น');
  });

  // ACC-SAVECARD-10 / SAVECARD-Account-10: month 13 is a bad date, not an expired card.
  it('flags invalid expiry month as a date error instead of expired', () => {
    const form = { ...validForm, expiry: '13/30' };
    expect(getCheckoutCardFieldErrors(form).expiry).toBe('กรุณากรอกวันหมดอายุให้ถูกต้อง (MM/YY)');
    expect(validateCheckoutCardForm(form)).toBe('กรุณากรอกวันหมดอายุให้ถูกต้อง (MM/YY)');
  });

  it('flags an invalid month before the year is entered', () => {
    const form = { ...validForm, expiry: '13' };
    expect(getCheckoutCardFieldErrors(form).expiry).toBe('กรุณากรอกวันหมดอายุให้ถูกต้อง (MM/YY)');
  });

  it('flags an incomplete expiry on submit', () => {
    const form = { ...validForm, expiry: '12' };
    expect(getCheckoutCardFieldErrors(form).expiry).toBeUndefined();
    expect(getCheckoutCardFieldErrors(form, { showEmptyRequired: true }).expiry).toBe(
      'กรุณากรอกวันหมดอายุให้ถูกต้อง (MM/YY)',
    );
  });

  it('flags an implausible far-future year as a date error instead of valid', () => {
    const form = { ...validForm, expiry: '09/87' };
    expect(getCheckoutCardFieldErrors(form).expiry).toBe('กรุณากรอกวันหมดอายุให้ถูกต้อง (MM/YY)');
    expect(validateCheckoutCardForm(form)).toBe('กรุณากรอกวันหมดอายุให้ถูกต้อง (MM/YY)');
  });

  it('flags short CVV when digits present', () => {
    const form = { ...validForm, cvv: '12' };
    expect(getCheckoutCardFieldErrors(form).cvv).toBe('กรุณากรอกรหัส CVV 3 หลัก');
    expect(validateCheckoutCardForm(form)).toBe('กรุณากรอกรหัส CVV 3 หลัก');
  });

  it('requires CVV by default when empty', () => {
    const form = { ...validForm, cvv: '' };
    expect(validateCheckoutCardForm(form)).toBe('กรุณากรอกรหัส CVV');
  });

  it('accepts empty CVV when requireCvv is false', () => {
    const form = { ...validForm, cvv: '' };
    expect(getCheckoutCardFieldErrors(form, { requireCvv: false })).toEqual({});
    expect(validateCheckoutCardForm(form, { requireCvv: false })).toBeNull();
  });

  it('accepts valid card form', () => {
    expect(getCheckoutCardFieldErrors(validForm)).toEqual({});
    expect(validateCheckoutCardForm(validForm)).toBeNull();
  });
});

describe('prepareCardPayment save-new-card gate', () => {
  const validForm = {
    cardNumber: '4242-4242-4242-4242',
    cardName: 'Test User',
    expiry: '12/30',
    cvv: '123',
  };

  it('blocks tokenize when a saved-card shopper must tap บันทึก first', async () => {
    const onSaveNewCardRequired = vi.fn();
    registerCheckoutCardPaymentBridge(
      createCheckoutCardPaymentBridge({
        getCardForm: () => validForm,
        clearCardForm: vi.fn(),
        getSavedPaymentMethodId: () => null,
        getSavedCardCvv: () => '',
        promptSavedCardCvv: vi.fn(),
        shouldUseSavedCard: () => false,
        getSaveCardForNextTime: () => false,
        shouldRequireSaveNewCardBeforePay: () => true,
        onSaveNewCardRequired,
        getRequireCvv: () => true,
      }),
    );

    await expect(prepareCardPayment()).rejects.toBeInstanceOf(SaveNewCardBeforePayError);
    expect(onSaveNewCardRequired).toHaveBeenCalledTimes(1);
    registerCheckoutCardPaymentBridge(null);
  });
});
