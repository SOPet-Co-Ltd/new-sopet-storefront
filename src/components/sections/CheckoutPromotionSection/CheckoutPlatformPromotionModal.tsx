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
  PromotionValidationError,
  SoftPromotionIneligibilityError,
  guestPhoneForPromotionValidation,
  typedCouponErrorMessage,
  validateCheckoutPromotionCode,
} from '@/lib/checkout/validateCheckoutPromotion';
import { buildAppliedPromotionsFromCodes } from '@/lib/checkout/buildAppliedPromotionsFromCodes';
import {
  buildPromotionKindLookup,
  initialSelectedPromotionCodes,
  isPromotionCheckboxDisabledByKind,
  isPromotionCodeSelected,
  normalizePromotionCodeKey,
  promotionKindLimitMessage,
  togglePromotionCodeInSet,
  trySelectPromotionCodeInSet,
} from '@/lib/checkout/promotionModalSelection';
import {
  type PlatformPromotion,
  type PlatformPromotionSelection,
} from '@/lib/checkout/platformPromotionUtils';
import {
  estimatePromotionDiscount,
  formatStorePromotionDiscountLabel,
  mergeListTimeEligibility,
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
  appliedPromotions: NonNullable<PlatformPromotionSelection>[];
  guestContactPhone?: string;
  onClose: () => void;
  onConfirm: (promotions: NonNullable<PlatformPromotionSelection>[]) => void;
  /** Section-level list-time batch — avoids duplicate validatePromotions + keeps banner parity. */
  sharedListTime?: SharedPlatformListTimeEligibility;
};

export function CheckoutPlatformPromotionModal({
  isOpen,
  subtotal,
  shippingFee = 0,
  cartLines,
  appliedPromotions,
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
  const [selectedCodes, setSelectedCodes] = useState<Set<string>>(() =>
    initialSelectedPromotionCodes(appliedPromotions),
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

  const promotionsKindLookup = useMemo(
    () => buildPromotionKindLookup(allPromotions),
    [allPromotions],
  );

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

  const orderedCodes = useMemo(() => {
    const seen = new Set<string>();
    const ordered: string[] = [];
    const push = (code: string) => {
      const key = normalizePromotionCodeKey(code);
      if (seen.has(key)) return;
      seen.add(key);
      ordered.push(code);
    };
    for (const promotion of appliedPromotions) {
      push(promotion.code);
    }
    for (const promotion of available) {
      push(promotion.code);
    }
    for (const promotion of validatedPromotions) {
      push(promotion.code);
    }
    for (const code of selectedCodes) {
      if (!seen.has(code)) {
        ordered.push(code);
      }
    }
    return ordered;
  }, [appliedPromotions, available, selectedCodes, validatedPromotions]);

  const footerDiscountAmount = useMemo(() => {
    let total = 0;
    for (const code of orderedCodes) {
      if (!isPromotionCodeSelected(selectedCodes, code)) continue;
      const promotion = allPromotions.find(
        (candidate) => candidate.code.toUpperCase() === code.toUpperCase(),
      );
      if (!promotion) continue;
      total += estimatePromotionDiscount(
        promotion as StorePromotion,
        subtotal,
        cartLines,
        shippingFee,
      );
    }
    return total;
  }, [allPromotions, cartLines, orderedCodes, selectedCodes, shippingFee, subtotal]);

  const selectedCount = selectedCodes.size;

  const listTimePending =
    promotions.length > 0 &&
    (effectiveBatchStatus === 'idle' || effectiveBatchStatus === 'loading');
  // Hold skeleton until auth + catalog + list-time batch settle — avoids available/unavailable flash.
  const showListSkeleton = authLoading || loading || listTimePending;
  const showApplyFooter = available.length > 0 || appliedPromotions.length > 0;

  // Reset modal state when it opens/closes, adjusting state during render
  // instead of syncing via an effect (avoids an extra render pass).
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setSelectedCodes(initialSelectedPromotionCodes(appliedPromotions));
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

      const promoType = matchedPromotion?.type ?? result.type;
      const codeToSelect = matchedPromotion?.code ?? result.code;
      const lookup = matchedPromotion
        ? promotionsKindLookup
        : (() => {
            const withHidden = new Map(promotionsKindLookup);
            withHidden.set(normalizePromotionCodeKey(result.code), { type: promoType });
            return withHidden;
          })();

      const nextSelected = trySelectPromotionCodeInSet(
        selectedCodes,
        codeToSelect,
        promoType,
        lookup,
      );
      if (!nextSelected) {
        setManualError(promotionKindLimitMessage(promoType));
        return;
      }

      if (!matchedPromotion) {
        const hiddenPromotion: PlatformPromotion = {
          id: result.code,
          code: result.code,
          name: result.name,
          description: null,
          type: result.type ?? 'fixed_amount',
          discountValue: result.discountAmount,
          minPurchaseAmount: null,
          maxDiscountAmount: null,
          expiresAt: null,
          scope: 'platform',
          storeId: null,
          conditions: null,
          autoApply: false,
          priority: 0,
        };
        setValidatedPromotions((prev) => [...prev, hiddenPromotion]);
      }

      setSelectedCodes(nextSelected);
    } catch (err) {
      if (err instanceof SoftPromotionIneligibilityError) {
        setManualError(err.message);
        return;
      }
      if (err instanceof PromotionValidationError) {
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
      if (selectedCodes.size === 0) {
        onConfirm([]);
        onClose();
        return;
      }

      const applied = await buildAppliedPromotionsFromCodes({
        selectedCodes,
        orderedCodes,
        allPromotions: catalogPromotions,
        subtotal,
        shippingFee,
        lines: cartLines,
        isAuthenticated,
        guestContactPhone,
        validatePromotion,
      });

      onConfirm(applied);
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
          <p className="sop-body-xs-regular text-sop-neutral-gray-400">
            เลือกได้ส่วนลดสินค้า 1 โค้ด และส่วนลดค่าส่ง 1 โค้ด แล้วกดใช้ส่วนลดที่เลือก
          </p>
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
                {selectedCount === 0
                  ? 'ไม่ใช้ส่วนลด'
                  : selectedCount === 1
                    ? 'ใช้ส่วนลดนี้'
                    : `ใช้ส่วนลดที่เลือก (${selectedCount})`}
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
                  const isSelected = isPromotionCodeSelected(selectedCodes, promotion.code);
                  const kindBlocked = isPromotionCheckboxDisabledByKind({
                    selectedCodes,
                    promotionCode: promotion.code,
                    promotionType: promotion.type,
                    promotionsByCode: promotionsKindLookup,
                  });

                  return (
                    <SelectableStorePromotionCard
                      key={promotion.id}
                      promotion={promotion}
                      storeSubtotal={subtotal}
                      selected={isSelected}
                      disabled={listTimePending || kindBlocked}
                      multiSelect
                      onSelect={() =>
                        setSelectedCodes((prev) => togglePromotionCodeInSet(prev, promotion.code))
                      }
                    />
                  );
                })}
                {showApplyFooter ? (
                  <NoStoreDiscountCard
                    selected={selectedCount === 0}
                    onSelect={() => setSelectedCodes(new Set())}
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
