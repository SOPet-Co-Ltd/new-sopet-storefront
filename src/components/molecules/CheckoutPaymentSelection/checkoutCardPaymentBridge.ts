import {
  BeamConfigurationError,
  parseCardExpiry,
  tokenizeCard,
  type TokenizeCardInput,
  type TokenizedCard,
} from '@/lib/payment/beam';
import {
  cleanCardNumber,
  getCvvLength,
  isCompleteCardNumber,
  isCompleteExpiry,
  isExpiryDateValid,
  isExpiryMonthValid,
  isExpiryYearPlausible,
  isValidCardNumberLuhn,
  isValidCvv,
} from './paymentFormat';

export type CheckoutCardFormState = {
  cardNumber: string;
  cardName: string;
  expiry: string;
  cvv: string;
};

export const EMPTY_CHECKOUT_CARD_FORM: CheckoutCardFormState = {
  cardNumber: '',
  cardName: '',
  expiry: '',
  cvv: '',
};

export type CardPaymentPayload =
  | {
      type: 'token';
      cardToken: string;
      cardSecurityCode: string;
      tokenizedCard: TokenizedCard;
      saveCardForNextTime: boolean;
      cardForm: CheckoutCardFormState;
    }
  | { type: 'saved'; savedPaymentMethodId: string; cardSecurityCode: string };

type CheckoutCardPaymentBridge = {
  getCardForm: () => CheckoutCardFormState;
  validateCardForm: () => boolean;
  tokenizeCardForCheckout: () => Promise<TokenizedCard>;
  clearCardForm: () => void;
  getSavedPaymentMethodId: () => string | null;
  getSavedCardCvv: () => string;
  /** Opens the CVV confirmation modal and resolves with the entered CVV. */
  promptSavedCardCvv: () => Promise<string>;
  shouldUseSavedCard: () => boolean;
  getSaveCardForNextTime: () => boolean;
  shouldRequireSaveNewCardBeforePay: () => boolean;
  onSaveNewCardRequired: () => void;
  /** When false, PAN/name/expiry suffice (CVV is collected at pay time for saved cards). */
  getRequireCvv: () => boolean;
};

let bridge: CheckoutCardPaymentBridge | null = null;

type CardPaymentValidityListener = () => void;
const cardPaymentValidityListeners = new Set<CardPaymentValidityListener>();

export function subscribeCheckoutCardPaymentValidity(
  listener: CardPaymentValidityListener,
): () => void {
  cardPaymentValidityListeners.add(listener);
  return () => {
    cardPaymentValidityListeners.delete(listener);
  };
}

export function notifyCheckoutCardPaymentValidityChange(): void {
  for (const listener of cardPaymentValidityListeners) {
    listener();
  }
}

export function registerCheckoutCardPaymentBridge(next: CheckoutCardPaymentBridge | null): void {
  bridge = next;
  notifyCheckoutCardPaymentValidityChange();
}

export function isCheckoutCardPaymentReady(): boolean {
  if (!bridge) {
    return true;
  }

  if (bridge.shouldUseSavedCard()) {
    // CVV is collected in the confirmation modal at pay time.
    return Boolean(bridge.getSavedPaymentMethodId());
  }

  return bridge.validateCardForm();
}

/** Saved cards keep no CVV; Beam requires one on every charge (3 digits, or 4 for Amex). */
export function isValidSavedCardCvv(cvv: string): boolean {
  return /^\d{3,4}$/.test(cvv.trim());
}

/** Shopper closed the saved-card CVV dialog. Not a payment failure. */
export class SavedCardCvvCancelledError extends Error {
  constructor() {
    super('ยกเลิกการยืนยันรหัส CVV');
    this.name = 'SavedCardCvvCancelledError';
  }
}

/** Shoppers with saved cards must tap บันทึก before paying with a new card form. */
export const SAVE_NEW_CARD_BEFORE_PAY_MESSAGE = 'กรุณาบันทึกบัตรใหม่ก่อนชำระเงิน';

export class SaveNewCardBeforePayError extends Error {
  constructor() {
    super(SAVE_NEW_CARD_BEFORE_PAY_MESSAGE);
    this.name = 'SaveNewCardBeforePayError';
  }
}

export type CheckoutCardFieldErrors = Partial<
  Record<keyof CheckoutCardFormState, string | null | undefined>
>;

function getExpiryFieldError(expiry: string, showEmptyRequired: boolean): string | undefined {
  if (!expiry) {
    return showEmptyRequired ? 'กรุณากรอกวันหมดอายุ' : undefined;
  }

  const monthDigits = expiry.split('/')[0]?.replace(/\D/g, '') ?? '';
  if (monthDigits.length >= 2 && !isExpiryMonthValid(expiry)) {
    return 'กรุณากรอกวันหมดอายุให้ถูกต้อง (MM/YY)';
  }

  if (isCompleteExpiry(expiry)) {
    if (!isExpiryYearPlausible(expiry)) {
      return 'กรุณากรอกวันหมดอายุให้ถูกต้อง (MM/YY)';
    }
    if (!isExpiryDateValid(expiry)) {
      return 'บัตรหมดอายุแล้ว กรุณาใช้บัตรอื่น';
    }
    return undefined;
  }

  if (showEmptyRequired || expiry.length >= 4) {
    return 'กรุณากรอกวันหมดอายุให้ถูกต้อง (MM/YY)';
  }

  return undefined;
}

export function getCheckoutCardFieldErrors(
  form: CheckoutCardFormState,
  options?: { showEmptyRequired?: boolean; requireCvv?: boolean },
): CheckoutCardFieldErrors {
  const errors: CheckoutCardFieldErrors = {};
  const requireCvv = options?.requireCvv !== false;
  const cardDigits = cleanCardNumber(form.cardNumber);

  if (!cardDigits) {
    if (options?.showEmptyRequired) {
      errors.cardNumber = 'กรุณากรอกหมายเลขบัตร';
    }
  } else if (isCompleteCardNumber(form.cardNumber) && !isValidCardNumberLuhn(form.cardNumber)) {
    errors.cardNumber = 'หมายเลขบัตรไม่ถูกต้อง';
  }

  if (!form.cardName.trim()) {
    if (options?.showEmptyRequired) {
      errors.cardName = 'กรุณากรอกชื่อบนบัตร';
    }
  }

  const expiry = form.expiry.trim();
  const expiryError = getExpiryFieldError(expiry, options?.showEmptyRequired === true);
  if (expiryError) {
    errors.expiry = expiryError;
  }

  if (requireCvv) {
    const cvvDigits = form.cvv.replace(/\D/g, '');
    if (!cvvDigits) {
      if (options?.showEmptyRequired) {
        errors.cvv = 'กรุณากรอกรหัส CVV';
      }
    } else if (!isValidCvv(form.cvv, form.cardNumber)) {
      const cvvLength = getCvvLength(form.cardNumber);
      errors.cvv = cvvLength === 4 ? 'กรุณากรอกรหัส CVV 4 หลัก' : 'กรุณากรอกรหัส CVV 3 หลัก';
    }
  }

  return errors;
}

function buildTokenizeInput(form: CheckoutCardFormState): TokenizeCardInput {
  const { month, year } = parseCardExpiry(form.expiry);

  return {
    number: cleanCardNumber(form.cardNumber),
    expirationMonth: month,
    expirationYear: year,
    name: form.cardName.trim(),
  };
}

export function validateCheckoutCardForm(
  form: CheckoutCardFormState,
  options?: { requireCvv?: boolean },
): string | null {
  const fieldErrors = getCheckoutCardFieldErrors(form, {
    showEmptyRequired: true,
    requireCvv: options?.requireCvv,
  });
  const firstError =
    fieldErrors.cardNumber ?? fieldErrors.cardName ?? fieldErrors.expiry ?? fieldErrors.cvv ?? null;

  if (firstError) {
    return firstError;
  }

  if (!isCompleteCardNumber(form.cardNumber) || !isValidCardNumberLuhn(form.cardNumber)) {
    return 'หมายเลขบัตรไม่ถูกต้อง';
  }

  if (!isCompleteExpiry(form.expiry) || !isExpiryDateValid(form.expiry)) {
    return 'กรุณากรอกวันหมดอายุให้ถูกต้อง (MM/YY)';
  }

  try {
    parseCardExpiry(form.expiry);
  } catch (error) {
    return error instanceof Error ? error.message : 'กรุณากรอกวันหมดอายุให้ถูกต้อง (MM/YY)';
  }

  return null;
}

export async function prepareCardPayment(): Promise<CardPaymentPayload> {
  if (!bridge) {
    throw new Error('กรุณากรอกข้อมูลบัตรเครดิตให้ครบ');
  }

  if (bridge.shouldUseSavedCard()) {
    const savedPaymentMethodId = bridge.getSavedPaymentMethodId();
    if (!savedPaymentMethodId) {
      throw new Error('กรุณาเลือกบัตรที่บันทึกไว้');
    }

    let cardSecurityCode = bridge.getSavedCardCvv().trim();
    if (!isValidSavedCardCvv(cardSecurityCode)) {
      cardSecurityCode = (await bridge.promptSavedCardCvv()).trim();
    }
    if (!isValidSavedCardCvv(cardSecurityCode)) {
      throw new Error('กรุณากรอกรหัส CVV ของบัตรที่บันทึกไว้');
    }

    return { type: 'saved', savedPaymentMethodId, cardSecurityCode };
  }

  if (bridge.shouldRequireSaveNewCardBeforePay()) {
    bridge.onSaveNewCardRequired();
    throw new SaveNewCardBeforePayError();
  }

  const form = bridge.getCardForm();
  const requireCvv = bridge.getRequireCvv();
  const validationError = validateCheckoutCardForm(form, { requireCvv });
  if (validationError) {
    throw new Error(validationError);
  }

  try {
    const tokenizedCard = await bridge.tokenizeCardForCheckout();
    const saveCardForNextTime = bridge.getSaveCardForNextTime();
    const cardForm = bridge.getCardForm();
    return {
      type: 'token',
      cardToken: tokenizedCard.cardToken,
      cardSecurityCode: form.cvv.replace(/\D/g, ''),
      tokenizedCard,
      saveCardForNextTime,
      cardForm,
    };
  } catch (error) {
    if (error instanceof BeamConfigurationError) {
      throw error;
    }

    throw error instanceof Error
      ? error
      : new Error('ไม่สามารถสร้าง token บัตรได้ กรุณาตรวจสอบข้อมูลบัตร');
  }
}

export async function prepareCardPaymentToken(): Promise<string> {
  const payload = await prepareCardPayment();
  if (payload.type !== 'token') {
    throw new Error('กรุณากรอกข้อมูลบัตรเครดิตให้ครบ');
  }

  return payload.cardToken;
}

export function createCheckoutCardPaymentBridge(handlers: {
  getCardForm: () => CheckoutCardFormState;
  clearCardForm: () => void;
  getSavedPaymentMethodId: () => string | null;
  getSavedCardCvv: () => string;
  promptSavedCardCvv: () => Promise<string>;
  shouldUseSavedCard: () => boolean;
  getSaveCardForNextTime: () => boolean;
  shouldRequireSaveNewCardBeforePay: () => boolean;
  onSaveNewCardRequired: () => void;
  getRequireCvv: () => boolean;
}): CheckoutCardPaymentBridge {
  return {
    getCardForm: handlers.getCardForm,
    clearCardForm: handlers.clearCardForm,
    getSavedPaymentMethodId: handlers.getSavedPaymentMethodId,
    getSavedCardCvv: handlers.getSavedCardCvv,
    promptSavedCardCvv: handlers.promptSavedCardCvv,
    shouldUseSavedCard: handlers.shouldUseSavedCard,
    getSaveCardForNextTime: handlers.getSaveCardForNextTime,
    shouldRequireSaveNewCardBeforePay: handlers.shouldRequireSaveNewCardBeforePay,
    onSaveNewCardRequired: handlers.onSaveNewCardRequired,
    getRequireCvv: handlers.getRequireCvv,
    validateCardForm: () =>
      validateCheckoutCardForm(handlers.getCardForm(), {
        requireCvv: handlers.getRequireCvv(),
      }) === null,
    tokenizeCardForCheckout: async () => tokenizeCard(buildTokenizeInput(handlers.getCardForm())),
  };
}
