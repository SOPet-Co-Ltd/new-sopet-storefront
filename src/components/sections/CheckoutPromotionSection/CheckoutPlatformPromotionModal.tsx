'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Modal } from '@/components/atoms/Modal';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useAuth } from '@/lib/hooks/useAuth';
import { useCheckout as useCheckoutMutations } from '@/lib/hooks/useCheckout';
import { useActivePlatformPromotions } from '@/lib/hooks/useActivePlatformPromotions';
import {
  buildValidatePromotionsInput,
  useValidatePromotions,
} from '@/lib/hooks/useValidatePromotions';
import {
  SoftPromotionIneligibilityError,
  guestPhoneForPromotionValidation,
  typedCouponErrorMessage,
  validateCheckoutPromotionCode,
} from '@/lib/checkout/validateCheckoutPromotion';
import {
  getInitialPlatformPromotionSelection,
  type PlatformPromotion,
  type PlatformPromotionModalSelection,
  type PlatformPromotionSelection,
} from '@/lib/checkout/platformPromotionUtils';
import {
  estimatePromotionDiscount,
  formatStorePromotionDiscountLabel,
  mergeListTimeEligibility,
  parseStorePromotionConditions,
  type ListTimeBatchStatus,
  type MergedListTimeEligibility,
  type PromotionEligibilityBatchItem,
  type PromotionEstimateCartLine,
  type StorePromotion,
} from '@/lib/checkout/storePromotionUtils';
import { cn } from '@/lib/utils';
import {
  NoStoreDiscountCard,
  PromotionCouponsEmptyState,
  SelectableStorePromotionCard,
  SoftEligibilityErrorBanner,
  UnavailableStorePromotionCard,
} from '@/components/sections/CheckoutSection/StorePromotionCouponCard';

type PromoSectionProps = {
  title: string;
  count: number;
  children: React.ReactNode;
};

function PromoSection({ title, count, children }: PromoSectionProps) {
  if (count === 0) return null;

  return (
    <section className="flex flex-col gap-sop-12px">
      <h3 className="sop-body-sm-regular text-sop-neutral-gray-200">
        {title} ({count})
      </h3>
      {children}
    </section>
  );
}

export type SharedPlatformListTimeEligibility = {
  batchStatus: ListTimeBatchStatus;
  batchItems: PromotionEligibilityBatchItem[] | null;
  merged: MergedListTimeEligibility;
};

type CheckoutPlatformPromotionModalProps = {
  isOpen: boolean;
  subtotal: number;
  /** Order-wide shipping fee for shipping-type promo preview/batch. */
  shippingFee?: number;
  /** Cart lines for BxGy Rule A/B preview (optional; omit → BxGy estimate ฿0). */
  cartLines?: PromotionEstimateCartLine[];
  appliedPromotion: PlatformPromotionSelection;
  guestContactPhone?: string;
  onClose: () => void;
  onConfirm: (promotion: PlatformPromotionSelection) => void;
  /** Section-level list-time batch — avoids duplicate validatePromotions + keeps banner parity. */
  sharedListTime?: SharedPlatformListTimeEligibility;
};

export function CheckoutPlatformPromotionModal({
  isOpen,
  subtotal,
  shippingFee = 0,
  cartLines,
  appliedPromotion,
  guestContactPhone,
  onClose,
  onConfirm,
  sharedListTime,
}: CheckoutPlatformPromotionModalProps) {
  const isMobile = useIsMobile(768);
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const isGuest = !isAuthenticated;
  const guestPhone = guestPhoneForPromotionValidation(isAuthenticated, guestContactPhone);
  const { promotions, loading, error } = useActivePlatformPromotions(isOpen);
  const { validatePromotion, validatingPromotion } = useCheckoutMutations();
  const { validatePromotions } = useValidatePromotions();

  const [manualCode, setManualCode] = useState('');
  const [selection, setSelection] = useState<PlatformPromotionModalSelection>(() =>
    getInitialPlatformPromotionSelection(appliedPromotion),
  );
  const [validatedPromotions, setValidatedPromotions] = useState<PlatformPromotion[]>([]);
  const [manualError, setManualError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  const [batchStatus, setBatchStatus] = useState<ListTimeBatchStatus>('idle');
  const [batchItems, setBatchItems] = useState<PromotionEligibilityBatchItem[] | null>(null);

  const allPromotions = useMemo(() => {
    const byCode = new Map<string, PlatformPromotion>();

    for (const promotion of promotions) {
      byCode.set(promotion.code.toUpperCase(), promotion);
    }

    for (const promotion of validatedPromotions) {
      byCode.set(promotion.code.toUpperCase(), promotion);
    }

    return Array.from(byCode.values());
  }, [promotions, validatedPromotions]);

  const catalogPromotions = allPromotions as StorePromotion[];

  const effectiveBatchStatus = sharedListTime?.batchStatus ?? batchStatus;
  const effectiveBatchItems = sharedListTime?.batchItems ?? batchItems;

  const { available, unavailable, softEligibilityError } = useMemo(() => {
    if (sharedListTime) {
      return sharedListTime.merged;
    }
    return mergeListTimeEligibility(
      catalogPromotions,
      subtotal,
      { isGuest, cartLines },
      effectiveBatchStatus === 'success' ? effectiveBatchItems : null,
      effectiveBatchStatus,
    );
  }, [
    cartLines,
    catalogPromotions,
    effectiveBatchItems,
    effectiveBatchStatus,
    isGuest,
    sharedListTime,
    subtotal,
  ]);

  const selectedPromotion = useMemo(() => {
    if (selection.type !== 'promo') return null;
    return (
      allPromotions.find(
        (promotion) => promotion.code.toUpperCase() === selection.code.toUpperCase(),
      ) ?? null
    );
  }, [allPromotions, selection]);

  const footerDiscountAmount = useMemo(() => {
    if (selection.type === 'none' || !selectedPromotion) return 0;
    return estimatePromotionDiscount(
      selectedPromotion as StorePromotion,
      subtotal,
      cartLines,
      shippingFee,
    );
  }, [cartLines, selectedPromotion, selection, shippingFee, subtotal]);

  const listTimePending =
    promotions.length > 0 &&
    (effectiveBatchStatus === 'idle' || effectiveBatchStatus === 'loading');
  // Hold skeleton until auth + catalog + list-time batch settle — avoids available/unavailable flash.
  const showListSkeleton = authLoading || loading || listTimePending;
  const showApplyFooter = available.length > 0 || Boolean(appliedPromotion);

  // Reset modal state when it opens/closes, adjusting state during render
  // instead of syncing via an effect (avoids an extra render pass).
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setSelection(getInitialPlatformPromotionSelection(appliedPromotion));
      setManualCode('');
      setValidatedPromotions([]);
      setBatchStatus('idle');
      setBatchItems(null);
    } else {
      setManualError(null);
      setConfirmError(null);
      setIsConfirming(false);
      setBatchStatus('idle');
      setBatchItems(null);
    }
  }

  // Empty catalog → clear batch during render (avoids set-state-in-effect).
  if (
    isOpen &&
    !loading &&
    !error &&
    promotions.length === 0 &&
    (batchStatus !== 'idle' || batchItems !== null)
  ) {
    setBatchStatus('idle');
    setBatchItems(null);
  }

  // List-time batch on open (AC-046) — one validatePromotions; cancel stale on close/catalog change.
  useEffect(() => {
    if (sharedListTime || !isOpen || loading || error || promotions.length === 0) return;

    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled) return;
      setBatchStatus('loading');
    });

    const input = buildValidatePromotionsInput({
      promotions,
      subtotal,
      storeId: null,
      shippingFee,
      lines: cartLines,
    });

    void validatePromotions(input).then((result) => {
      if (cancelled) return;
      if (result?.items) {
        setBatchItems(result.items);
        setBatchStatus('success');
      } else {
        setBatchItems(null);
        setBatchStatus('error');
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    cartLines,
    error,
    isOpen,
    loading,
    promotions,
    sharedListTime,
    shippingFee,
    subtotal,
    validatePromotions,
  ]);

  const handleApplyManualCode = async () => {
    const normalizedCode = manualCode.trim();
    if (!normalizedCode) {
      setManualError('กรุณากรอกโค้ดส่วนลด');
      return;
    }

    setManualError(null);

    try {
      const result = await validateCheckoutPromotionCode({
        code: normalizedCode,
        subtotal,
        shippingFee,
        lines: cartLines,
        guestPhone,
        validatePromotion,
      });

      const matchedPromotion = allPromotions.find(
        (promotion) => promotion.code.toUpperCase() === result.code.toUpperCase(),
      );

      if (matchedPromotion) {
        setSelection({ type: 'promo', code: matchedPromotion.code });
      } else {
        setValidatedPromotions((prev) => [
          ...prev,
          {
            id: result.code,
            code: result.code,
            name: result.name,
            description: null,
            type: 'fixed_amount',
            discountValue: result.discountAmount,
            minPurchaseAmount: null,
            maxDiscountAmount: null,
            expiresAt: null,
            scope: 'platform',
            storeId: null,
            conditions: null,
            autoApply: false,
            priority: 0,
          },
        ]);
        setSelection({ type: 'promo', code: result.code });
      }
    } catch (err) {
      if (err instanceof SoftPromotionIneligibilityError) {
        setManualError(err.message);
        return;
      }
      setManualError(typedCouponErrorMessage(err, 'โค้ดส่วนลดไม่ถูกต้องหรือหมดอายุแล้ว'));
    }
  };

  const handleConfirm = async () => {
    setConfirmError(null);
    setIsConfirming(true);

    try {
      if (selection.type === 'none') {
        onConfirm(null);
        onClose();
        return;
      }

      const result = await validateCheckoutPromotionCode({
        code: selection.code,
        subtotal,
        shippingFee,
        lines: cartLines,
        guestPhone,
        validatePromotion,
      });

      const matched = allPromotions.find(
        (promotion) => promotion.code.toUpperCase() === result.code.toUpperCase(),
      );
      const productId = matched
        ? (parseStorePromotionConditions(matched.conditions).productId ?? null)
        : null;

      onConfirm({
        code: result.code,
        name: result.name,
        discountAmount: result.discountAmount,
        type: matched?.type ?? null,
        discountValue: matched?.discountValue ?? null,
        maxDiscountAmount: matched?.maxDiscountAmount ?? null,
        freeUnits: result.freeUnits ?? null,
        productId,
      });
      onClose();
    } catch (err) {
      if (err instanceof SoftPromotionIneligibilityError) {
        setConfirmError(err.message);
        return;
      }
      setConfirmError(typedCouponErrorMessage(err, 'คูปองไม่ถูกต้อง หรือเงื่อนไขไม่ครบถ้วน'));
    } finally {
      setIsConfirming(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Modal
      width={712}
      onClose={onClose}
      data-testid="checkout-platform-promotion-modal"
      header={
        <div className="flex w-full flex-col gap-sop-12px">
          <h2 className="sop-body-lg-medium text-sop-neutral-gray-200">เลือกส่วนลดแพลตฟอร์ม</h2>
          <div className="flex items-stretch gap-sop-16px">
            <div className="min-w-0 flex-1">
              <Input
                hasTitle={false}
                title=""
                variant="flat"
                size="md"
                placeholder="กรอกโค้ดส่วนลด"
                value={manualCode}
                onChange={(event) => {
                  setManualCode(event.target.value);
                  if (manualError) setManualError(null);
                }}
                state={manualError ? 'error' : 'default'}
                description={manualError ?? undefined}
                data-testid="platform-promotion-code-input"
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    void handleApplyManualCode();
                  }
                }}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size={isMobile ? 'md' : 'lg'}
              rounded="rounded"
              disabled={manualCode.trim().length === 0 || validatingPromotion}
              onClick={() => {
                void handleApplyManualCode();
              }}
              data-testid="platform-promotion-apply-code-button"
            >
              {validatingPromotion ? 'กำลังตรวจสอบ...' : 'ใช้โค้ด'}
            </Button>
          </div>
        </div>
      }
      footer={
        <div
          className={cn(
            'border-t border-sop-neutral-grayalpha-200 px-sop-16px pb-sop-16px pt-sop-16px',
            showApplyFooter ? 'flex items-end justify-between gap-sop-16px' : 'flex justify-center',
          )}
        >
          {showApplyFooter ? (
            <>
              <div className="min-w-0">
                <p className="sop-body-xs-regular text-sop-neutral-gray-400">ส่วนลดที่จะได้รับ</p>
                <p className="sop-headline-sm-medium text-sop-system-error-500">
                  {formatStorePromotionDiscountLabel(footerDiscountAmount)}
                </p>
              </div>
              <Button
                type="button"
                variant="primary"
                size="lg"
                rounded="full"
                className="shrink-0 px-sop-24px"
                disabled={isConfirming || listTimePending}
                loading={isConfirming}
                onClick={() => {
                  void handleConfirm();
                }}
                data-testid="platform-promotion-confirm-button"
              >
                ใช้ส่วนลดนี้
              </Button>
            </>
          ) : (
            <Button type="button" variant="primary" size="lg" rounded="full" onClick={onClose}>
              ตกลง
            </Button>
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-sop-20px px-sop-16px pb-sop-16px">
        {showListSkeleton ? (
          <div className="animate-pulse space-y-3 py-sop-20px">
            <div className="h-27.5 rounded-sop-20px bg-sop-neutral-gray-500" />
            <div className="h-27.5 rounded-sop-20px bg-sop-neutral-gray-500" />
          </div>
        ) : null}

        {error && !showListSkeleton ? (
          <p className="sop-body-sm-regular text-sop-system-error-500">
            ไม่สามารถโหลดส่วนลดแพลตฟอร์มได้
          </p>
        ) : null}

        {!showListSkeleton ? (
          <>
            {softEligibilityError ? <SoftEligibilityErrorBanner /> : null}

            <PromoSection title="ใช้ได้ตอนนี้" count={available.length}>
              <div className="grid grid-cols-1 gap-sop-8px sm:grid-cols-2">
                {available.map((promotion) => {
                  const isSelected =
                    selection.type === 'promo' &&
                    selection.code.toUpperCase() === promotion.code.toUpperCase();

                  return (
                    <SelectableStorePromotionCard
                      key={promotion.id}
                      promotion={promotion}
                      storeSubtotal={subtotal}
                      selected={isSelected}
                      disabled={listTimePending}
                      onSelect={() => setSelection({ type: 'promo', code: promotion.code })}
                    />
                  );
                })}
                {showApplyFooter ? (
                  <NoStoreDiscountCard
                    selected={selection.type === 'none'}
                    onSelect={() => setSelection({ type: 'none' })}
                  />
                ) : null}
              </div>
            </PromoSection>

            <PromoSection title="ใช้ไม่ได้ตอนนี้" count={unavailable.length}>
              <div className="grid grid-cols-1 gap-sop-8px sm:grid-cols-2">
                {unavailable.map((entry) => (
                  <UnavailableStorePromotionCard
                    key={entry.promotion.id}
                    promotion={entry.promotion}
                    storeSubtotal={subtotal}
                    isGuest={isGuest}
                    cartLines={cartLines}
                    softReasonOverride={entry.softReasonOverride}
                  />
                ))}
              </div>
            </PromoSection>

            {available.length === 0 && unavailable.length === 0 ? (
              <PromotionCouponsEmptyState />
            ) : null}
          </>
        ) : null}

        {confirmError ? (
          <p className="sop-body-xs-regular text-sop-system-error-500">{confirmError}</p>
        ) : null}
      </div>
    </Modal>
  );
}
