'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { useQuery } from '@apollo/client/react';
import { Button } from '@/components/atoms/Button';
import {
  PlusIcon,
  QrCodeIcon,
  SubtractIcon,
  WalletIcon,
  LeftArrowIcon,
} from '@/components/atoms/icons';
import { getErrorMessage } from '@/lib/errors/getErrorMessage';
import { useAuth } from '@/lib/hooks/useAuth';
import { usePaymentMethods } from '@/lib/hooks/usePaymentMethods';
import { useCheckout, type PaymentMethod } from '@/lib/providers/CheckoutProvider';
import { BankTransferDetailsDocument } from '@/lib/graphql/generated/graphql';
import { useCheckoutTotals } from '@/lib/hooks/useCheckoutTotals';
import { parseCardExpiry } from '@/lib/payment/beam';
import { encryptCardTransportPayload } from '@/lib/payment/cardTransport';
import { cn } from '@/lib/utils';
import { CardPaymentForm } from './CardPaymentForm';
import {
  createCheckoutCardPaymentBridge,
  EMPTY_CHECKOUT_CARD_FORM,
  getCheckoutCardFieldErrors,
  notifyCheckoutCardPaymentValidityChange,
  registerCheckoutCardPaymentBridge,
  SavedCardCvvCancelledError,
  validateCheckoutCardForm,
  type CheckoutCardFormState,
} from './checkoutCardPaymentBridge';
import { cleanCardNumber } from './paymentFormat';
import { PaymentMethodRadio } from './PaymentMethodRadio';
import { SavedCardCvvModal } from './SavedCardCvvModal';
import { SavedPaymentMethodOption } from './SavedPaymentMethodOption';
import {
  reconcileSavedCardSelectionAfterListChange,
  resolveDefaultSavedCardId,
} from './checkoutSavedCardSelection';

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

type CardEntryMode = 'saved' | 'new';

type PaymentMethodOptionProps = {
  value: PaymentMethod;
  selectedValue: PaymentMethod | null;
  label: string;
  icon: React.ReactNode;
  onChange: (method: PaymentMethod) => void;
  disabled?: boolean;
};

function PaymentMethodOption({
  value,
  selectedValue,
  label,
  icon,
  onChange,
  disabled = false,
}: PaymentMethodOptionProps) {
  const isSelected = selectedValue === value;

  return (
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      aria-disabled={disabled}
      disabled={disabled}
      data-testid={`payment-method-${value}`}
      onClick={() => onChange(value)}
      className={cn(
        'flex w-full items-center justify-between rounded-sop-16px border border-sop-neutral-grayalpha-200 bg-sop-base-white px-sop-24px py-sop-20px text-left transition-colors',
        'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-sop-neutral-grayalpha-100',
        'hover:bg-sop-primary-50 disabled:cursor-not-allowed disabled:opacity-60',
      )}
    >
      <span className="flex items-center gap-sop-12px">
        <PaymentMethodRadio checked={isSelected} />
        <span className="sop-body-sm-regular text-sop-neutral-gray-200">{label}</span>
      </span>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center">{icon}</span>
    </button>
  );
}

function formatCheckoutAmount(amount: number): string {
  return `฿${amount.toLocaleString('th-TH', {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function CheckoutPaymentSelection() {
  const { paymentMethod, setPaymentMethod, isSubmitting } = useCheckout();
  const { finalPrice } = useCheckoutTotals();
  const { isAuthenticated, customer } = useAuth();
  const canSaveCard = isAuthenticated && Boolean(customer);
  const {
    paymentMethods,
    addPaymentMethod,
    setDefaultPaymentMethod,
    loading: paymentMethodsLoading,
    refetch: refetchPaymentMethods,
  } = usePaymentMethods();
  const { data: bankTransferData, loading: bankTransferLoading } = useQuery(
    BankTransferDetailsDocument,
    { fetchPolicy: 'cache-first' },
  );
  const bankTransferAvailable = Boolean(bankTransferData?.bankTransferDetails);
  const paymentOptions = useMemo(
    () =>
      bankTransferAvailable
        ? [BANK_TRANSFER_OPTION, ...BASE_PAYMENT_OPTIONS, ...WALLET_PAYMENT_OPTIONS]
        : [...BASE_PAYMENT_OPTIONS, ...WALLET_PAYMENT_OPTIONS],
    [bankTransferAvailable],
  );
  const [cardForm, setCardForm] = useState<CheckoutCardFormState>(EMPTY_CHECKOUT_CARD_FORM);
  const [cardFormError, setCardFormError] = useState<string | null>(null);
  const [cardEntryMode, setCardEntryMode] = useState<CardEntryMode>('new');
  const [selectedSavedCardId, setSelectedSavedCardId] = useState<string | null>(null);
  const [saveCardForNextTime, setSaveCardForNextTime] = useState(false);
  const [saveCardActionHighlight, setSaveCardActionHighlight] = useState(false);
  const [savedCardCvv, setSavedCardCvv] = useState('');
  const [cvvModalOpen, setCvvModalOpen] = useState(false);
  const [isSavingCard, setIsSavingCard] = useState(false);
  const cardFormRef = useRef(cardForm);
  const cardEntryModeRef = useRef(cardEntryMode);
  const selectedSavedCardIdRef = useRef(selectedSavedCardId);
  const saveCardForNextTimeRef = useRef(saveCardForNextTime);
  const savedCardCvvRef = useRef(savedCardCvv);
  const cvvPromptResolverRef = useRef<((cvv: string) => void) | null>(null);
  const cvvPromptRejectRef = useRef<((error: Error) => void) | null>(null);
  const paymentPanelRef = useRef<HTMLDivElement | null>(null);
  const saveCardButtonRef = useRef<HTMLButtonElement | null>(null);
  const hasSavedCardsRef = useRef(false);
  const refetchPaymentMethodsRef = useRef(refetchPaymentMethods);
  const [emptyPaymentMethodsResolved, setEmptyPaymentMethodsResolved] = useState(false);
  const [prevHasSavedCards, setPrevHasSavedCards] = useState<boolean | null>(null);
  const [prevSavedCardIdsKey, setPrevSavedCardIdsKey] = useState<string | null>(null);

  useLayoutEffect(() => {
    refetchPaymentMethodsRef.current = refetchPaymentMethods;
  }, [refetchPaymentMethods]);

  if (!canSaveCard && emptyPaymentMethodsResolved) {
    setEmptyPaymentMethodsResolved(false);
  } else if (canSaveCard && paymentMethods.length > 0 && emptyPaymentMethodsResolved) {
    setEmptyPaymentMethodsResolved(false);
  } else if (
    canSaveCard &&
    !paymentMethodsLoading &&
    paymentMethods.length === 0 &&
    !emptyPaymentMethodsResolved
  ) {
    setEmptyPaymentMethodsResolved(true);
  }

  const hasSavedCards = canSaveCard && paymentMethods.length > 0;
  const savedCardIdsKey = useMemo(
    () => paymentMethods.map((method) => method.id).join(','),
    [paymentMethods],
  );
  const isFirstSavedCard =
    canSaveCard &&
    paymentMethods.length === 0 &&
    (emptyPaymentMethodsResolved || !paymentMethodsLoading);
  const saveCardLabel = isFirstSavedCard
    ? 'บันทึกไว้ใช้ครั้งถัดไป และตั้งเป็นค่าเริ่มต้น'
    : 'ตั้งเป็นค่าเริ่มต้น';
  const showSavedCards = paymentMethod === 'card' && hasSavedCards && cardEntryMode === 'saved';
  const showNewCardForm = paymentMethod === 'card' && !showSavedCards;
  const selectedSavedCard = paymentMethods.find((method) => method.id === selectedSavedCardId);

  // Adjust saved-card selection state when availability changes, following the
  // "adjusting state when a prop changes" pattern (no effect needed for this).
  if (hasSavedCards !== prevHasSavedCards) {
    setPrevHasSavedCards(hasSavedCards);
    if (!hasSavedCards) {
      setCardEntryMode('new');
      setSelectedSavedCardId(null);
    } else {
      setSelectedSavedCardId((current) => current ?? resolveDefaultSavedCardId(paymentMethods));
    }
  }

  // Drop a selection that disappeared from the list (for example, deleted in
  // profile). Hold the update until card is the active method so a change made
  // on another method is applied when the shopper returns to card.
  if (
    paymentMethod === 'card' &&
    !paymentMethodsLoading &&
    savedCardIdsKey !== prevSavedCardIdsKey
  ) {
    setPrevSavedCardIdsKey(savedCardIdsKey);
    const next = reconcileSavedCardSelectionAfterListChange(paymentMethods, selectedSavedCardId);
    if (next) {
      if (next.shouldClearCvv) {
        setSavedCardCvv('');
      }
      setCardEntryMode(next.cardEntryMode);
      setSelectedSavedCardId(next.selectedSavedCardId);
    }
  }

  useEffect(() => {
    if (!canSaveCard) {
      return;
    }

    void refetchPaymentMethodsRef.current();
  }, [canSaveCard]);

  useEffect(() => {
    if (!canSaveCard) {
      return;
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void refetchPaymentMethodsRef.current();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [canSaveCard]);

  useLayoutEffect(() => {
    cardFormRef.current = cardForm;
    cardEntryModeRef.current = cardEntryMode;
    selectedSavedCardIdRef.current = selectedSavedCardId;
    saveCardForNextTimeRef.current = saveCardForNextTime;
    savedCardCvvRef.current = savedCardCvv;
    hasSavedCardsRef.current = hasSavedCards;
    notifyCheckoutCardPaymentValidityChange();
  }, [
    cardEntryMode,
    cardForm,
    hasSavedCards,
    saveCardForNextTime,
    savedCardCvv,
    selectedSavedCardId,
  ]);

  const requireCvvInCardForm = !hasSavedCards;
  const cardFieldErrors = useMemo(
    () => getCheckoutCardFieldErrors(cardForm, { requireCvv: requireCvvInCardForm }),
    [cardForm, requireCvvInCardForm],
  );

  useEffect(() => {
    if (bankTransferLoading) return;

    if (paymentMethod === null) {
      setPaymentMethod(bankTransferAvailable ? 'bank_transfer' : 'promptpay');
      return;
    }

    // Bank transfer is off until admin configures account details.
    if (paymentMethod === 'bank_transfer' && !bankTransferAvailable) {
      setPaymentMethod('promptpay');
    }
  }, [bankTransferAvailable, bankTransferLoading, paymentMethod, setPaymentMethod]);

  const clearCardForm = useCallback(() => {
    setCardForm(EMPTY_CHECKOUT_CARD_FORM);
    setCardFormError(null);
    setSaveCardForNextTime(false);
    saveCardForNextTimeRef.current = false;
    setSaveCardActionHighlight(false);
    setSavedCardCvv('');
  }, []);

  const scrollSaveCardButtonIntoView = useCallback(() => {
    const target = saveCardButtonRef.current ?? paymentPanelRef.current;
    if (!target?.scrollIntoView) {
      return;
    }
    // Wait for highlight state to paint (mobile pay bar is fixed over the scrollport).
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      });
    });
  }, []);

  useLayoutEffect(() => {
    if (!saveCardActionHighlight) {
      return;
    }
    scrollSaveCardButtonIntoView();
  }, [saveCardActionHighlight, scrollSaveCardButtonIntoView]);

  const onSaveNewCardRequired = useCallback(() => {
    setSaveCardActionHighlight(true);
    scrollSaveCardButtonIntoView();
  }, [scrollSaveCardButtonIntoView]);

  const rejectCvvPrompt = useCallback(() => {
    setCvvModalOpen(false);
    setSavedCardCvv('');
    const reject = cvvPromptRejectRef.current;
    cvvPromptResolverRef.current = null;
    cvvPromptRejectRef.current = null;
    reject?.(new SavedCardCvvCancelledError());
  }, []);

  const promptSavedCardCvv = useCallback(() => {
    return new Promise<string>((resolve, reject) => {
      cvvPromptResolverRef.current = (cvv: string) => {
        cvvPromptResolverRef.current = null;
        cvvPromptRejectRef.current = null;
        setCvvModalOpen(false);
        setSavedCardCvv('');
        resolve(cvv);
      };
      cvvPromptRejectRef.current = reject;
      setSavedCardCvv('');
      setCvvModalOpen(true);
    });
  }, []);

  useEffect(() => {
    registerCheckoutCardPaymentBridge(
      createCheckoutCardPaymentBridge({
        getCardForm: () => cardFormRef.current,
        clearCardForm,
        getSavedPaymentMethodId: () => selectedSavedCardIdRef.current,
        getSavedCardCvv: () => savedCardCvvRef.current,
        promptSavedCardCvv,
        shouldUseSavedCard: () =>
          cardEntryModeRef.current === 'saved' && Boolean(selectedSavedCardIdRef.current),
        getSaveCardForNextTime: () => saveCardForNextTimeRef.current,
        shouldRequireSaveNewCardBeforePay: () =>
          hasSavedCardsRef.current &&
          cardEntryModeRef.current === 'new' &&
          validateCheckoutCardForm(cardFormRef.current, { requireCvv: false }) === null,
        onSaveNewCardRequired,
        getRequireCvv: () => !hasSavedCardsRef.current,
      }),
    );

    return () => {
      registerCheckoutCardPaymentBridge(null);
      rejectCvvPrompt();
    };
  }, [clearCardForm, onSaveNewCardRequired, promptSavedCardCvv, rejectCvvPrompt]);

  const handlePaymentMethodChange = useCallback(
    (method: PaymentMethod) => {
      if (isSubmitting) {
        return;
      }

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
    },
    [clearCardForm, hasSavedCards, isSubmitting, paymentMethod, paymentMethods, setPaymentMethod],
  );

  const handleAddNewCard = useCallback(() => {
    if (isSubmitting) {
      return;
    }
    setCardEntryMode('new');
    clearCardForm();
  }, [clearCardForm, isSubmitting]);

  const handleBackToSavedCards = useCallback(() => {
    if (isSubmitting) {
      return;
    }
    setCardEntryMode('saved');
    clearCardForm();
  }, [clearCardForm, isSubmitting]);

  const handleSaveCard = useCallback(async () => {
    if (isSubmitting || isSavingCard) {
      return;
    }

    const validationError = validateCheckoutCardForm(cardForm, { requireCvv: false });
    if (validationError) {
      setCardFormError(validationError);
      return;
    }

    setIsSavingCard(true);
    setCardFormError(null);

    try {
      const { month, year } = parseCardExpiry(cardForm.expiry);
      const cardCipher = await encryptCardTransportPayload({
        cardholderName: cardForm.cardName.trim(),
        pan: cleanCardNumber(cardForm.cardNumber),
        expiryMonth: month,
        expiryYear: year,
      });
      const setAsDefault = saveCardForNextTimeRef.current;
      const saved = await addPaymentMethod({
        cardCipher,
        isDefault: setAsDefault,
      });

      let savedId = saved?.id;
      if (setAsDefault && savedId && !saved?.isDefault) {
        const defaulted = await setDefaultPaymentMethod(savedId);
        savedId = defaulted?.id ?? savedId;
      }

      setSaveCardActionHighlight(false);
      clearCardForm();
      setCardEntryMode('saved');
      if (savedId) {
        setSelectedSavedCardId(savedId);
      }
    } catch (error) {
      setCardFormError(getErrorMessage(error, 'ไม่สามารถบันทึกบัตรได้ กรุณาลองใหม่อีกครั้ง'));
    } finally {
      setIsSavingCard(false);
    }
  }, [
    addPaymentMethod,
    cardForm,
    clearCardForm,
    isSavingCard,
    isSubmitting,
    setDefaultPaymentMethod,
  ]);

  return (
    <div
      ref={paymentPanelRef}
      className="mb-sop-16px min-h-60 w-full scroll-mt-sop-16px scroll-mb-[calc(6rem+env(safe-area-inset-bottom,0px))] rounded-sop-20 bg-sop-base-white p-sop-24px"
      data-testid="checkout-payment-selection"
    >
      <div className="flex items-center gap-sop-8px">
        <WalletIcon size={{ mobile: 24 }} color="#9C6ADE" />
        <h2 className="sop-body-lg-medium text-sop-primary-500">วิธีการชำระเงิน</h2>
      </div>

      <div className="mt-sop-16px flex flex-col gap-sop-20px">
        <div role="radiogroup" aria-label="วิธีการชำระเงิน" className="flex flex-col gap-sop-12px">
          {paymentOptions.map((option) => (
            <PaymentMethodOption
              key={option.value}
              value={option.value}
              selectedValue={paymentMethod}
              label={option.label}
              icon={option.icon}
              onChange={handlePaymentMethodChange}
              disabled={isSubmitting}
            />
          ))}
        </div>

        {paymentMethod === 'card' ? (
          <>
            <div className="h-px w-full bg-sop-neutral-grayalpha-200" />

            {showSavedCards ? (
              <div className="flex flex-col gap-sop-20px">
                <div className="flex items-center justify-between gap-sop-12px">
                  <p className="sop-body-md-regular text-sop-neutral-gray-300">บัตรที่บันทึกไว้</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    rounded="full"
                    disabled={isSubmitting}
                    data-testid="checkout-add-new-card-button"
                    onClick={handleAddNewCard}
                    className="h-8 border-sop-secondary-500 px-sop-20px text-sop-secondary-500 hover:bg-sop-secondary-50"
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
                {cardEntryMode === 'new' && hasSavedCards ? (
                  <div className="flex items-center justify-between gap-sop-12px">
                    <button
                      type="button"
                      disabled={isSubmitting || isSavingCard}
                      onClick={handleBackToSavedCards}
                      className="flex items-center gap-sop-8px text-sop-neutral-gray-300 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <LeftArrowIcon size={{ mobile: 16 }} color="currentColor" />
                      <span className="sop-body-md-medium">เพิ่มบัตรใหม่</span>
                    </button>
                    <Button
                      ref={saveCardButtonRef}
                      type="button"
                      variant="outline"
                      size="sm"
                      rounded="full"
                      disabled={isSubmitting || isSavingCard}
                      data-testid="checkout-save-card-button"
                      onClick={handleSaveCard}
                      className={cn(
                        'h-8 scroll-mb-[calc(6rem+env(safe-area-inset-bottom,0px))] border-sop-secondary-500 px-sop-20px text-sop-secondary-500 hover:bg-sop-secondary-50',
                        saveCardActionHighlight &&
                          'ring-2 ring-sop-secondary-500 ring-offset-2 animate-pulse',
                      )}
                    >
                      {isSavingCard ? 'กำลังบันทึก...' : 'บันทึก'}
                    </Button>
                  </div>
                ) : (
                  <p className="sop-body-md-regular text-sop-neutral-gray-300">ข้อมูลบัตรของคุณ</p>
                )}
                <CardPaymentForm
                  value={cardForm}
                  showCvv={requireCvvInCardForm}
                  disabled={isSubmitting}
                  onChange={(next) => {
                    if (isSubmitting) {
                      return;
                    }
                    setCardForm(next);
                    if (cardFormError) {
                      setCardFormError(null);
                    }
                    if (saveCardActionHighlight) {
                      setSaveCardActionHighlight(false);
                    }
                  }}
                  fieldErrors={cardFieldErrors}
                  error={cardFormError}
                  showSaveCardCheckbox={canSaveCard}
                  saveCardLabel={saveCardLabel}
                  saveCardChecked={saveCardForNextTime}
                  onSaveCardChange={(checked) => {
                    if (!isSubmitting) {
                      saveCardForNextTimeRef.current = checked;
                      setSaveCardForNextTime(checked);
                    }
                  }}
                />
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      <SavedCardCvvModal
        open={cvvModalOpen}
        brand={selectedSavedCard?.brand ?? ''}
        lastFour={selectedSavedCard?.lastFour ?? ''}
        amountLabel={formatCheckoutAmount(finalPrice)}
        onCancel={rejectCvvPrompt}
        onConfirm={(cvv) => {
          cvvPromptResolverRef.current?.(cvv);
        }}
      />
    </div>
  );
}
