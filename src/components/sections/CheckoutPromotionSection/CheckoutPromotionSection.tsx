'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { CloseIcon, PlusIcon, TicketSaleIcon } from '@/components/atoms/icons';
import { useIsMobile } from '@/hooks/useIsMobile';
import {
  applyCheckoutPromotionCode,
  getPromotionApplyErrorMessage,
} from '@/components/sections/CheckoutSection/useCheckoutSubmit';
import {
  formatAvailablePromotionSuggestion,
  formatPlatformPromotionAppliedDescription,
  getPlatformPromotionSectionStage,
  shouldClearAppliedPlatformPromotion,
  type PlatformPromotionSectionStage,
  type PlatformPromotionSelection,
} from '@/lib/checkout/platformPromotionUtils';
import {
  toPromotionEstimateCartLines,
  type StorePromotion,
} from '@/lib/checkout/storePromotionUtils';
import { usePromotionListTimeEligibility } from '@/lib/hooks/usePromotionListTimeEligibility';
import { useCheckout as useCheckoutMutations } from '@/lib/hooks/useCheckout';
import { useCheckoutTotals } from '@/lib/hooks/useCheckoutTotals';
import { useActivePlatformPromotions } from '@/lib/hooks/useActivePlatformPromotions';
import { useAuth } from '@/lib/hooks/useAuth';
import { useCheckoutCartSelection } from '@/lib/hooks/useCheckoutCartSelection';
import { useCheckout } from '@/lib/providers/CheckoutProvider';
import { cn } from '@/lib/utils';
import { CheckoutPlatformPromotionModal } from './CheckoutPlatformPromotionModal';

type PlatformPromotionBottomCardProps = {
  stage: PlatformPromotionSectionStage;
  availableCount: number;
  name?: string;
  description?: string;
  onOpenModal: () => void;
  onRemove: () => void;
  disabled?: boolean;
};

function PlatformPromotionBottomCard({
  stage,
  availableCount,
  name,
  description,
  onOpenModal,
  onRemove,
  disabled = false,
}: PlatformPromotionBottomCardProps) {
  const isMobile = useIsMobile(768);

  if (stage === 'active') {
    return (
      <div
        className={cn(
          'flex w-full items-center gap-sop-12px rounded-sop-16px border border-sop-neutral-grayalpha-300 py-sop-12px',
          isMobile ? 'p-sop-12px' : 'px-sop-16px',
          disabled && 'opacity-60',
        )}
        data-testid="applied-platform-promotion"
        data-stage="active"
      >
        <span
          className="flex shrink-0 items-center rounded-sop-12px bg-sop-primary-200 p-sop-12px"
          aria-hidden
        >
          <TicketSaleIcon color="#9C6ADE" size={{ mobile: 28, desktop: 28 }} />
        </span>
        <div className="min-w-0 flex-1 text-sop-primary-500">
          <p
            className={cn(
              'line-clamp-2 break-words',
              isMobile ? 'sop-body-sm-medium' : 'sop-body-lg-medium',
            )}
            title={name}
          >
            {name}
          </p>
          <p
            className={cn(
              'line-clamp-2 break-words',
              isMobile ? 'sop-body-xs-regular' : 'sop-body-md-regular',
            )}
            title={description}
          >
            {description}
          </p>
        </div>
        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          className="flex h-sop-20px w-sop-20px shrink-0 cursor-pointer items-center justify-center disabled:cursor-not-allowed"
          aria-label="ลบส่วนลดแพลตฟอร์ม"
          data-testid="remove-platform-promotion-button"
        >
          <CloseIcon color="#949495" size={{ mobile: 20, desktop: 20 }} />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpenModal}
      disabled={disabled}
      data-testid={
        stage === 'suggest'
          ? 'platform-promotion-suggest-button'
          : 'platform-promotion-picker-button'
      }
      data-stage={stage}
      className={cn(
        'flex w-full cursor-pointer items-center gap-sop-12px rounded-sop-16px border border-dashed border-sop-primary-300 text-left',
        isMobile ? 'p-sop-12px' : 'px-sop-16px py-sop-12px',
        'disabled:cursor-not-allowed disabled:opacity-60',
      )}
    >
      <span
        className="flex shrink-0 items-center rounded-sop-12px bg-sop-primary-200 p-sop-12px"
        aria-hidden
      >
        <PlusIcon color="#9C6ADE" size={{ mobile: 28, desktop: 28 }} />
      </span>
      {stage === 'suggest' ? (
        <span
          className={cn(
            'text-sop-primary-500 underline',
            isMobile ? 'sop-body-xs-regular' : 'sop-body-md-regular',
          )}
        >
          {formatAvailablePromotionSuggestion(availableCount)}
        </span>
      ) : (
        <span
          className={cn(
            'text-sop-primary-500',
            isMobile ? 'sop-body-xs-regular' : 'sop-body-md-regular',
          )}
        >
          เลือกส่วนลดแพลตฟอร์ม
        </span>
      )}
    </button>
  );
}

type CheckoutPromotionSectionProps = {
  guestContactPhone?: string;
};

export function CheckoutPromotionSection({ guestContactPhone }: CheckoutPromotionSectionProps) {
  const isMobile = useIsMobile(768);
  const { isAuthenticated } = useAuth();
  const isGuest = !isAuthenticated;
  const { selectedSubtotal: subtotal, selectedItems } = useCheckoutCartSelection();
  const {
    promotions,
    loading: loadingPromotions,
    error: promotionsError,
  } = useActivePlatformPromotions(true);
  const { validatePromotion, validatingPromotion } = useCheckoutMutations();
  const {
    promotionCode,
    promotionName,
    promotionDiscount,
    promotionType,
    promotionDiscountValue,
    promotionMaxDiscountAmount,
    promotionFreeUnits,
    promotionProductId,
    setPromotion,
    setPromotionName,
    setPromotionDiscount,
    setPromotionType,
    setPromotionDiscountValue,
    setPromotionMaxDiscountAmount,
    setPromotionFreeUnits,
    setPromotionProductId,
    isSubmitting,
    shippingByStoreId,
  } = useCheckout();
  const [manualCode, setManualCode] = useState(promotionCode ?? '');
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (
    !isSubmitting &&
    !loadingPromotions &&
    shouldClearAppliedPlatformPromotion(promotionCode, subtotal, promotions)
  ) {
    setPromotion(null);
    setPromotionName(null);
    setPromotionDiscount(0);
    setPromotionType(null);
    setPromotionDiscountValue(null);
    setPromotionMaxDiscountAmount(null);
    setPromotionFreeUnits(null);
    setPromotionProductId(null);
    setManualCode('');
    setError(null);
  }

  const totals = useCheckoutTotals();
  const cartLines = useMemo(() => toPromotionEstimateCartLines(selectedItems), [selectedItems]);

  const platformShippingFee = useMemo(
    () =>
      Object.values(shippingByStoreId).reduce(
        (sum, selection) => sum + (selection.shippingFee ?? 0),
        0,
      ),
    [shippingByStoreId],
  );

  const appliedPromotion = useMemo<PlatformPromotionSelection>(() => {
    if (!promotionCode) return null;

    return {
      code: promotionCode,
      name: promotionName ?? promotionCode,
      discountAmount: promotionDiscount,
      type: promotionType,
      discountValue: promotionDiscountValue,
      maxDiscountAmount: promotionMaxDiscountAmount,
      freeUnits: promotionFreeUnits,
      productId: promotionProductId,
    };
  }, [
    promotionCode,
    promotionDiscount,
    promotionDiscountValue,
    promotionFreeUnits,
    promotionMaxDiscountAmount,
    promotionName,
    promotionProductId,
    promotionType,
  ]);

  const catalogPromotions = promotions as StorePromotion[];

  const {
    availablePromotionCount,
    batchStatus: listTimeBatchStatus,
    batchItems: listTimeBatchItems,
    merged: listTimeMerged,
  } = usePromotionListTimeEligibility({
    promotions,
    catalogPromotions,
    subtotal,
    shippingFee: platformShippingFee,
    cartLines,
    context: { isGuest, cartLines },
    enabled: !isSubmitting,
    catalogLoading: loadingPromotions,
    catalogError: Boolean(promotionsError),
  });

  const stage = getPlatformPromotionSectionStage(
    Boolean(appliedPromotion),
    availablePromotionCount,
  );

  const showBottomCard = Boolean(appliedPromotion) || !loadingPromotions;

  if (isSubmitting && isModalOpen) {
    setIsModalOpen(false);
  }

  const clearPromotion = () => {
    if (isSubmitting) {
      return;
    }
    setPromotion(null);
    setPromotionName(null);
    setPromotionDiscount(0);
    setPromotionType(null);
    setPromotionDiscountValue(null);
    setPromotionMaxDiscountAmount(null);
    setPromotionFreeUnits(null);
    setPromotionProductId(null);
    setManualCode('');
    setError(null);
  };

  const handleApplyCode = async () => {
    if (isSubmitting) {
      return;
    }

    const normalizedCode = manualCode.trim();

    if (!normalizedCode) {
      setError('กรุณากรอกโค้ดส่วนลด');
      return;
    }

    setError(null);

    try {
      await applyCheckoutPromotionCode({
        code: normalizedCode,
        subtotal,
        shippingFee: platformShippingFee,
        lines: cartLines,
        promotions: promotions as StorePromotion[],
        ...(isGuest && guestContactPhone ? { guestPhone: guestContactPhone } : {}),
        validatePromotion,
        setPromotion,
        setPromotionName,
        setPromotionDiscount,
        setPromotionType,
        setPromotionDiscountValue,
        setPromotionMaxDiscountAmount,
        setPromotionFreeUnits,
        setPromotionProductId,
      });
    } catch (applyError) {
      setPromotion(null);
      setPromotionName(null);
      setPromotionDiscount(0);
      setPromotionType(null);
      setPromotionDiscountValue(null);
      setPromotionMaxDiscountAmount(null);
      setPromotionFreeUnits(null);
      setPromotionProductId(null);
      setError(getPromotionApplyErrorMessage(applyError));
    }
  };

  const handleModalConfirm = (promotion: PlatformPromotionSelection) => {
    if (isSubmitting) {
      return;
    }

    if (!promotion) {
      clearPromotion();
      return;
    }

    setPromotion(promotion.code);
    setPromotionName(promotion.name);
    setPromotionDiscount(promotion.discountAmount);
    setPromotionType(promotion.type ?? null);
    setPromotionDiscountValue(promotion.discountValue ?? null);
    setPromotionMaxDiscountAmount(promotion.maxDiscountAmount ?? null);
    setPromotionFreeUnits(promotion.freeUnits ?? null);
    setPromotionProductId(promotion.productId ?? null);
    setManualCode(promotion.code);
    setError(null);
  };

  return (
    <>
      <section
        className="mb-sop-16px flex w-full flex-col gap-sop-16px rounded-sop-24px bg-sop-base-white px-sop-16px py-sop-20px lg:mb-sop-12px lg:px-sop-24px lg:py-sop-20px"
        data-testid="checkout-promotion-section"
        data-stage={stage}
      >
        <div className="flex items-center gap-sop-8px">
          <TicketSaleIcon color="#9C6ADE" size={{ mobile: 24, desktop: 24 }} />
          <h2 className="sop-body-md-medium text-sop-primary-500 lg:sop-body-lg-medium">
            ส่วนลดแพลตฟอร์ม Sopet
          </h2>
        </div>

        <div className="flex flex-col gap-sop-16px">
          <div className="flex flex-col gap-sop-8px">
            <div className={cn('flex gap-sop-16px', isMobile ? 'items-center' : 'items-stretch')}>
              <div className="min-w-0 flex-1">
                <Input
                  hasTitle={false}
                  title=""
                  variant="flat"
                  size="md"
                  textSize="xs"
                  state={error ? 'error' : 'default'}
                  placeholder="กรอกโค้ดส่วนลด"
                  value={manualCode}
                  disabled={isSubmitting}
                  onChange={(event) => {
                    setManualCode(event.target.value);
                    if (error) {
                      setError(null);
                    }
                  }}
                  className={cn(isMobile ? 'h-11 rounded-sop-8' : 'h-12 rounded-sop-12')}
                  autoComplete="off"
                  data-testid="promotion-code-input"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      void handleApplyCode();
                    }
                  }}
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size={isMobile ? 'md' : 'xl'}
                rounded="rounded"
                disabled={isSubmitting || manualCode.trim().length === 0 || validatingPromotion}
                onClick={() => {
                  void handleApplyCode();
                }}
                data-testid="promotion-apply-button"
              >
                {validatingPromotion ? 'กำลังตรวจสอบ...' : 'ใช้โค้ด'}
              </Button>
            </div>

            {error ? (
              <p className="sop-body-xs-regular text-sop-system-error-500">{error}</p>
            ) : null}
          </div>

          {showBottomCard ? (
            <PlatformPromotionBottomCard
              stage={stage}
              availableCount={availablePromotionCount}
              name={appliedPromotion?.name}
              description={
                appliedPromotion
                  ? formatPlatformPromotionAppliedDescription(totals.platformPromotionDiscount)
                  : undefined
              }
              disabled={isSubmitting}
              onOpenModal={() => setIsModalOpen(true)}
              onRemove={clearPromotion}
            />
          ) : null}
        </div>
      </section>

      <CheckoutPlatformPromotionModal
        isOpen={isModalOpen}
        subtotal={subtotal}
        shippingFee={platformShippingFee}
        cartLines={cartLines}
        appliedPromotion={appliedPromotion}
        guestContactPhone={guestContactPhone}
        onClose={() => setIsModalOpen(false)}
        onConfirm={handleModalConfirm}
        sharedListTime={{
          batchStatus: listTimeBatchStatus,
          batchItems: listTimeBatchItems,
          merged: listTimeMerged,
        }}
      />
    </>
  );
}
