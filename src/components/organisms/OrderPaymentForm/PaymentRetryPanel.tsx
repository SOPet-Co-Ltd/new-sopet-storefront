'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { useQuery } from '@apollo/client/react';
import { Button } from '@/components/atoms/Button';
import { PlusIcon, QrCodeIcon, SubtractIcon, WalletIcon } from '@/components/atoms/icons';
import { CardPaymentForm } from '@/components/molecules/CheckoutPaymentSelection/CardPaymentForm';
import {
  EMPTY_CHECKOUT_CARD_FORM,
  isValidSavedCardCvv,
  validateCheckoutCardForm,
  type CheckoutCardFormState,
} from '@/components/molecules/CheckoutPaymentSelection/checkoutCardPaymentBridge';
import { PaymentMethodRadio } from '@/components/molecules/CheckoutPaymentSelection/PaymentMethodRadio';
import { cleanCardNumber } from '@/components/molecules/CheckoutPaymentSelection/paymentFormat';
import { SavedCardCvvModal } from '@/components/molecules/CheckoutPaymentSelection/SavedCardCvvModal';
import { SavedPaymentMethodOption } from '@/components/molecules/CheckoutPaymentSelection/SavedPaymentMethodOption';
import { mapCheckoutPaymentMethodForApi } from '@/lib/checkout/checkoutPaymentMethod';
import { getErrorMessage } from '@/lib/errors/getErrorMessage';
import { BankTransferDetailsDocument } from '@/lib/graphql/generated/graphql';
import { useAuth } from '@/lib/hooks/useAuth';
import { usePaymentMethods } from '@/lib/hooks/usePaymentMethods';
import { BeamConfigurationError, parseCardExpiry, tokenizeCard } from '@/lib/payment/beam';
import { CardPaymentNetworkError } from '@/lib/payment/cardPaymentNetwork';
import { encryptCardSecurityCodeTransport } from '@/lib/payment/cardTransport';
import { buildSaveCardPayload, type SaveCardOnPaymentInput } from '@/lib/payment/saveCard';
import { isBeamSavedPaymentMethod } from '@/lib/payment/savedPaymentMethod';
import { PaymentRetryError } from '@/lib/payment/submitPaymentRetry';
import type { PaymentMethod } from '@/lib/providers/CheckoutProvider';
import { cn } from '@/lib/utils';

export type PaymentRetrySubmitInput = {
  /** Mid-QR / recovery: PromptPay, card, wallets, or bank transfer when platform-enabled. */
  paymentMethod: 'promptpay' | 'credit_card' | 'bank_transfer' | 'truemoney' | 'shopeepay';
  cardToken?: string;
  /** RSA-encrypted CVV for the new card token or the selected saved card. */
  cardSecurityCodeCipher?: string;
  savedPaymentMethodId?: string;
  /** Save after paid — never call addPaymentMethod before createPayment. */
  saveCard?: SaveCardOnPaymentInput;
};

export type PaymentRetryPanelProps = {
  /** Optional seed for invalid-option tests / rare re-entry; prefer user selection */
  initialPaymentMethod?: PaymentMethod | null;
  onSubmit?: (input: PaymentRetrySubmitInput) => void | Promise<void>;
  submitError?: string | null;
  /** Parent mutation in-flight (task-04 createPayment) */
  isSubmitting?: boolean;
  /** Notify parent so failed/recovery chrome can swap to the processing stage. */
  onSubmittingChange?: (submitting: boolean) => void;
  /**
   * Mid-QR wait: hide PromptPay so customers switch away from the active QR
   * (card / new card remain available). Failed and after-return keep PromptPay.
   */
  hidePromptPay?: boolean;
  /**
   * Bank-transfer wait: hide Bank Account option (already on that method).
   * Other recovery surfaces show it when admin has enabled bank transfer.
   */
  hideBankTransfer?: boolean;
  /** Amount shown in the saved-card CVV confirmation modal (e.g. ฿907.00). */
  amountLabel?: string;
};

type CardEntryMode = 'saved' | 'new';

type PaymentOption = {
  value: PaymentMethod;
  label: string;
  icon: React.ReactNode;
};

const BASE_PAYMENT_OPTIONS: PaymentOption[] = [
  {
    value: 'promptpay',
    label: 'QR Code / PromptPay',
    icon: <QrCodeIcon size={{ mobile: 28 }} color="#9C6ADE" />,
  },
  {
    value: 'card',
    label: 'Credit / Debit Card (บัตรเครดิต / เดบิต)',
    icon: <SubtractIcon size={{ mobile: 28 }} color="#9C6ADE" />,
  },
];

const BANK_TRANSFER_OPTION: PaymentOption = {
  value: 'bank_transfer',
  label: 'Bank Account (บัญชีธนาคาร)',
  icon: <WalletIcon size={{ mobile: 28 }} color="#9C6ADE" />,
};

const WALLET_PAYMENT_OPTIONS: PaymentOption[] = [
  {
    value: 'truemoney',
    label: 'TrueMoney Wallet',
    icon: (
      <Image
        src="/images/payment/truemoney.png"
        alt=""
        width={112}
        height={112}
        unoptimized
        className="h-7 w-7 object-contain"
      />
    ),
  },
  {
    value: 'shopeepay',
    label: 'Shopee Pay',
    icon: (
      <Image
        src="/images/payment/shopeepay.png"
        alt=""
        width={150}
        height={112}
        unoptimized
        className="h-7 w-7 object-contain"
      />
    ),
  },
];

function resolveDefaultSavedCardId(
  paymentMethods: ReturnType<typeof usePaymentMethods>['paymentMethods'],
): string | null {
  const usable = paymentMethods.filter(isBeamSavedPaymentMethod);
  if (usable.length === 0) {
    return null;
  }

  return usable.find((method) => method.isDefault)?.id ?? usable[0]?.id ?? null;
}

export function PaymentRetryPanel({
  initialPaymentMethod = null,
  onSubmit,
  submitError = null,
  isSubmitting: externalSubmitting = false,
  onSubmittingChange,
  hidePromptPay = false,
  hideBankTransfer = false,
  amountLabel = '฿0',
}: PaymentRetryPanelProps) {
  const { isAuthenticated, customer } = useAuth();
  const canSaveCard = isAuthenticated && Boolean(customer);
  const { paymentMethods, loading: paymentMethodsLoading } = usePaymentMethods();
  const { data: bankTransferData } = useQuery(BankTransferDetailsDocument, {
    fetchPolicy: 'cache-first',
  });
  const bankTransferAvailable = Boolean(bankTransferData?.bankTransferDetails);

  const visibleOptions = useMemo(() => {
    let options = hidePromptPay
      ? BASE_PAYMENT_OPTIONS.filter((option) => option.value !== 'promptpay')
      : [...BASE_PAYMENT_OPTIONS];

    if (bankTransferAvailable && !hideBankTransfer) {
      options = [...options, BANK_TRANSFER_OPTION];
    }

    return [...options, ...WALLET_PAYMENT_OPTIONS];
  }, [bankTransferAvailable, hideBankTransfer, hidePromptPay]);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(() => {
    if (hidePromptPay && initialPaymentMethod === 'promptpay') {
      return null;
    }
    if (hideBankTransfer && initialPaymentMethod === 'bank_transfer') {
      return null;
    }
    return initialPaymentMethod;
  });
  const [cardForm, setCardForm] = useState<CheckoutCardFormState>(EMPTY_CHECKOUT_CARD_FORM);
  const [cardFormError, setCardFormError] = useState<string | null>(null);
  const [cardEntryMode, setCardEntryMode] = useState<CardEntryMode>('new');
  const [selectedSavedCardId, setSelectedSavedCardId] = useState<string | null>(null);
  const [saveCardForNextTime, setSaveCardForNextTime] = useState(false);
  const [didInitFirstCardSave, setDidInitFirstCardSave] = useState(false);
  const [savedCardCvv, setSavedCardCvv] = useState('');
  const [cvvModalOpen, setCvvModalOpen] = useState(false);
  const [localSubmitting, setLocalSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  /** Sync lock so a second click cannot start encrypt/tokenize before state commits. */
  const submittingRef = useRef(false);

  const isSubmitting = externalSubmitting || localSubmitting;
  const hasSavedCards = canSaveCard && paymentMethods.length > 0;
  const isFirstSavedCard = canSaveCard && !paymentMethodsLoading && paymentMethods.length === 0;
  const saveCardLabel = isFirstSavedCard
    ? 'บันทึกไว้ใช้ครั้งถัดไป และตั้งเป็นค่าเริ่มต้น'
    : 'ตั้งเป็นค่าเริ่มต้น';

  if (isFirstSavedCard && !didInitFirstCardSave) {
    setDidInitFirstCardSave(true);
    setSaveCardForNextTime(true);
  }
  const bankTransferSelectable = bankTransferAvailable && !hideBankTransfer;
  const selectedPaymentMethod =
    paymentMethod === 'bank_transfer' && !bankTransferSelectable ? null : paymentMethod;
  const showSavedCards =
    selectedPaymentMethod === 'card' && hasSavedCards && cardEntryMode === 'saved';
  const showNewCardForm = selectedPaymentMethod === 'card' && !showSavedCards;
  const selectedSavedCard = paymentMethods.find((method) => method.id === selectedSavedCardId);
  const displayError = submitError ?? localError;

  useEffect(() => {
    onSubmittingChange?.(isSubmitting);
  }, [isSubmitting, onSubmittingChange]);

  // Plain functions: React Compiler memoizes; manual useCallback deps fought preserve-manual-memoization.
  const clearCardForm = () => {
    setCardForm(EMPTY_CHECKOUT_CARD_FORM);
    setCardFormError(null);
    setSaveCardForNextTime(false);
    setSavedCardCvv('');
  };

  const handlePaymentMethodChange = (method: PaymentMethod) => {
    if (isSubmitting) {
      return;
    }

    setLocalError(null);
    setCardFormError(null);

    if (method === 'card') {
      if (hasSavedCards) {
        setCardEntryMode('saved');
        setSelectedSavedCardId((current) => current ?? resolveDefaultSavedCardId(paymentMethods));
      } else {
        setCardEntryMode('new');
      }
    } else if (paymentMethod === 'card') {
      clearCardForm();
      setCardEntryMode('new');
      setSelectedSavedCardId(null);
    }

    setPaymentMethod(method);
  };

  const beginLocalSubmitting = (): boolean => {
    if (submittingRef.current || externalSubmitting) {
      return false;
    }
    submittingRef.current = true;
    setLocalSubmitting(true);
    // Close CVV modal only after the lock so the confirm click cannot fall through
    // onto ยืนยันการชำระเงิน underneath.
    setCvvModalOpen(false);
    return true;
  };

  const endLocalSubmitting = () => {
    submittingRef.current = false;
    setLocalSubmitting(false);
  };

  const cardPrepErrorMessage = (error: unknown, fallback: string): string => {
    if (
      error instanceof BeamConfigurationError ||
      error instanceof CardPaymentNetworkError ||
      error instanceof PaymentRetryError
    ) {
      return error.message;
    }
    if (error instanceof Error && error.message.trim()) {
      return error.message;
    }
    return getErrorMessage(error, fallback);
  };

  const handleSubmit = async (confirmedCvv?: string) => {
    // Ref + state: ignore double-clicks before React commits localSubmitting.
    if (submittingRef.current || isSubmitting) {
      return;
    }

    setLocalError(null);
    setCardFormError(null);

    if (selectedPaymentMethod === null) {
      setLocalError('กรุณาเลือกวิธีการชำระเงิน');
      return;
    }

    let apiPaymentMethod: PaymentRetrySubmitInput['paymentMethod'];
    try {
      const mapped = mapCheckoutPaymentMethodForApi(selectedPaymentMethod);
      if (mapped === 'cod') {
        setLocalError('ไม่รองรับวิธีการชำระเงินที่เลือก');
        return;
      }
      if (mapped === 'bank_transfer' && !bankTransferSelectable) {
        setLocalError('Bank Account (บัญชีธนาคาร) ยังไม่พร้อมใช้งาน');
        return;
      }
      apiPaymentMethod = mapped;
    } catch (error) {
      setLocalError(getErrorMessage(error, 'ไม่รองรับวิธีการชำระเงินที่เลือก'));
      return;
    }

    const payload: PaymentRetrySubmitInput = { paymentMethod: apiPaymentMethod };
    const usesNewCardForm =
      selectedPaymentMethod === 'card' && !(cardEntryMode === 'saved' && selectedSavedCardId);

    // Sync validation / CVV modal stay unlocked; lock only before the first await.
    if (selectedPaymentMethod === 'card') {
      if (cardEntryMode === 'saved' && selectedSavedCardId) {
        const cvv = (confirmedCvv ?? savedCardCvv).trim();
        if (!isValidSavedCardCvv(cvv)) {
          setCvvModalOpen(true);
          return;
        }
        if (selectedSavedCard && !isBeamSavedPaymentMethod(selectedSavedCard)) {
          setLocalError('บัตรนี้ไม่สามารถใช้ได้');
          return;
        }
        payload.savedPaymentMethodId = selectedSavedCardId;
        if (!beginLocalSubmitting()) {
          return;
        }
        try {
          payload.cardSecurityCodeCipher = await encryptCardSecurityCodeTransport(cvv);
        } catch (error) {
          setLocalError(cardPrepErrorMessage(error, 'ไม่สามารถเข้ารหัส CVV ได้'));
          endLocalSubmitting();
          return;
        }
      } else {
        const validationError = validateCheckoutCardForm(cardForm);
        if (validationError) {
          setCardFormError(validationError);
          return;
        }
      }
    }

    if (usesNewCardForm) {
      if (!beginLocalSubmitting()) {
        return;
      }
      try {
        const { month, year } = parseCardExpiry(cardForm.expiry);
        const tokenized = await tokenizeCard({
          number: cleanCardNumber(cardForm.cardNumber),
          expirationMonth: month,
          expirationYear: year,
          name: cardForm.cardName.trim(),
        });
        payload.cardToken = tokenized.cardToken;
        payload.cardSecurityCodeCipher = await encryptCardSecurityCodeTransport(cardForm.cvv);
        if (saveCardForNextTime) {
          payload.saveCard = await buildSaveCardPayload({
            cardholderName: cardForm.cardName,
            pan: cardForm.cardNumber,
            expiryMonth: tokenized.expiryMonth,
            expiryYear: tokenized.expiryYear,
            isDefault: true,
          });
        }
      } catch (error) {
        const message = cardPrepErrorMessage(
          error,
          'ไม่สามารถสร้าง token บัตรได้ กรุณาตรวจสอบข้อมูลบัตร',
        );
        setCardFormError(message);
        setLocalError(message);
        endLocalSubmitting();
        return;
      }
    }

    if (!submittingRef.current && !beginLocalSubmitting()) {
      return;
    }

    try {
      await onSubmit?.(payload);
      // Clear sensitive card fields only after a successful submit.
      // Stay locked until unmount/navigation (same as checkout isSubmitting).
      if (selectedPaymentMethod === 'card') {
        clearCardForm();
      }
      setCvvModalOpen(false);
      setSavedCardCvv('');
    } catch (error) {
      const message = cardPrepErrorMessage(error, 'ไม่สามารถสร้างการชำระเงินได้');
      setLocalError(message);
      endLocalSubmitting();
    }
  };

  return (
    <div
      className="mt-4 w-full rounded-[20px] bg-sop-neutral-gray-500 p-4"
      data-testid="payment-retry-panel"
    >
      <h2 className="text-lg font-semibold leading-7 text-gray-900">เลือกวิธีชำระเงินใหม่</h2>

      <div className="mt-4 flex flex-col gap-5">
        <div role="radiogroup" aria-label="วิธีการชำระเงิน" className="flex flex-col gap-sop-12px">
          {visibleOptions.map((option) => {
            const isSelected = selectedPaymentMethod === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={option.label}
                data-testid={`payment-method-${option.value}`}
                disabled={isSubmitting}
                onClick={() => handlePaymentMethodChange(option.value)}
                className={cn(
                  'flex w-full items-center justify-between rounded-sop-16px border border-sop-neutral-grayalpha-200 bg-sop-base-white px-sop-24px py-sop-20px text-left transition-colors',
                  'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-sop-neutral-grayalpha-100',
                  'hover:bg-sop-primary-50 disabled:cursor-not-allowed disabled:opacity-60',
                )}
              >
                <span className="flex items-center gap-sop-12px">
                  <PaymentMethodRadio checked={isSelected} />
                  <span className="text-base font-medium text-sop-neutral-gray-200">
                    {option.label}
                  </span>
                </span>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center">
                  {option.icon}
                </span>
              </button>
            );
          })}
        </div>

        {selectedPaymentMethod === 'card' ? (
          <>
            <div className="h-px w-full bg-sop-neutral-grayalpha-200" />

            {showSavedCards ? (
              <div className="flex flex-col gap-sop-20px">
                <div className="flex items-center justify-between gap-sop-12px">
                  <p className="text-base font-medium text-sop-neutral-gray-300">
                    บัตรที่บันทึกไว้
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    rounded="full"
                    disabled={isSubmitting}
                    data-testid="retry-add-new-card-button"
                    onClick={() => {
                      if (isSubmitting) {
                        return;
                      }
                      setCardEntryMode('new');
                      clearCardForm();
                    }}
                    className="border-sop-secondary-500 px-sop-20px text-sop-secondary-500 hover:bg-sop-secondary-50"
                    iconLeft={<PlusIcon size={{ mobile: 16 }} color="#FF6F61" />}
                  >
                    เพิ่มบัตรใหม่
                  </Button>
                </div>

                <div
                  role="radiogroup"
                  aria-label="บัตรที่บันทึกไว้"
                  className="flex flex-col gap-sop-12px"
                >
                  {paymentMethods.map((method) => (
                    <SavedPaymentMethodOption
                      key={method.id}
                      method={method}
                      selected={selectedSavedCardId === method.id}
                      disabled={isSubmitting}
                      onSelect={() => {
                        if (!isSubmitting) {
                          if (selectedSavedCardId !== method.id) {
                            setSavedCardCvv('');
                          }
                          setSelectedSavedCardId(method.id);
                        }
                      }}
                    />
                  ))}
                </div>
              </div>
            ) : null}

            {showNewCardForm ? (
              <div className="flex flex-col gap-sop-20px">
                <p className="text-base font-medium text-sop-neutral-gray-300">ข้อมูลบัตรของคุณ</p>
                <CardPaymentForm
                  value={cardForm}
                  disabled={isSubmitting}
                  onChange={(next) => {
                    if (isSubmitting) {
                      return;
                    }
                    setCardForm(next);
                    if (cardFormError) {
                      setCardFormError(null);
                    }
                  }}
                  error={cardFormError}
                  showSaveCardCheckbox={canSaveCard}
                  saveCardLabel={saveCardLabel}
                  saveCardChecked={saveCardForNextTime}
                  onSaveCardChange={(checked) => {
                    if (!isSubmitting) {
                      setSaveCardForNextTime(checked);
                    }
                  }}
                />
              </div>
            ) : null}
          </>
        ) : null}

        {displayError ? (
          <div
            className="rounded-xl border border-red-200 bg-red-50 p-3"
            role="alert"
            aria-live="polite"
          >
            <p className="text-base text-red-600">{displayError}</p>
          </div>
        ) : null}

        <Button
          type="button"
          variant="primary"
          size="xl"
          fill
          className="w-full"
          loading={isSubmitting}
          disabled={isSubmitting}
          onClick={() => {
            void handleSubmit();
          }}
        >
          ยืนยันการชำระเงิน
        </Button>
      </div>

      <SavedCardCvvModal
        open={cvvModalOpen}
        brand={selectedSavedCard?.brand ?? ''}
        lastFour={selectedSavedCard?.lastFour ?? ''}
        amountLabel={amountLabel}
        onCancel={() => {
          setCvvModalOpen(false);
          setSavedCardCvv('');
        }}
        onConfirm={(cvv) => {
          setSavedCardCvv(cvv);
          // Keep modal open until beginLocalSubmitting closes it — avoids the
          // confirm click falling through onto ยืนยันการชำระเงิน.
          void handleSubmit(cvv);
        }}
      />
    </div>
  );
}
