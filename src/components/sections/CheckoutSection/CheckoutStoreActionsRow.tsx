'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  CheckIcon,
  CloseIcon,
  RightArrowIcon,
  TicketSaleIcon,
  TruckIcon,
} from '@/components/atoms/icons';
import {
  formatStorePromotionDiscountLabel,
  toPromotionEstimateCartLines,
} from '@/lib/checkout/storePromotionUtils';
import { cn } from '@/lib/utils';
import { resolveStorePromoDiscount } from '@/lib/checkout/checkoutTotalsUtils';
import { useCheckoutCartSelection } from '@/lib/hooks/useCheckoutCartSelection';
import { useShippingOptions } from '@/lib/hooks/useShippingOptions';
import { useCheckout } from '@/lib/providers/CheckoutProvider';
import { formatCheckoutPrice } from './checkoutOrderItemUtils';
import { CheckoutShippingMethodModal } from './CheckoutShippingMethodModal';
import { CheckoutStorePromotionModal } from './CheckoutStorePromotionModal';

type CheckoutStoreActionButtonProps = {
  label: string;
  icon: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  children: ReactNode;
  testId?: string;
};

function CheckoutStoreActionButton({
  label,
  icon,
  onClick,
  disabled = false,
  children,
  testId,
}: CheckoutStoreActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
      className="flex min-w-0 flex-1 cursor-pointer items-center gap-sop-12px text-left disabled:cursor-not-allowed disabled:opacity-60"
    >
      <span className="flex h-sop-32px w-sop-32px shrink-0 items-center justify-center" aria-hidden>
        {icon}
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start justify-center">
        <span className="sop-body-xs-regular text-sop-base-black">{label}</span>
        {children}
      </span>
      <span className="flex h-sop-32px w-sop-32px shrink-0 items-center justify-center" aria-hidden>
        <RightArrowIcon size={{ mobile: 20 }} color="#949495" />
      </span>
    </button>
  );
}

type CheckoutStoreActionsRowProps = {
  storeId: string;
  storeName: string;
  storeSubtotal: number;
  guestContactPhone?: string;
};

export function CheckoutStoreActionsRow({
  storeId,
  storeName,
  storeSubtotal,
  guestContactPhone,
}: CheckoutStoreActionsRowProps) {
  const { options, loading, error } = useShippingOptions(storeId);
  const { selectedItemsByStore } = useCheckoutCartSelection();
  const {
    shippingByStoreId,
    setShipping,
    storePromotionsByStoreId,
    appendStorePromotion,
    removeStorePromotion,
    isSubmitting,
  } = useCheckout();
  const [isShippingModalOpen, setIsShippingModalOpen] = useState(false);
  const [isPromotionModalOpen, setIsPromotionModalOpen] = useState(false);

  const cartLines = useMemo(() => {
    const storeGroup = selectedItemsByStore.find((group) => group.storeId === storeId);
    return toPromotionEstimateCartLines(storeGroup?.items ?? []);
  }, [selectedItemsByStore, storeId]);

  const appliedPromotions = storePromotionsByStoreId[storeId] ?? [];
  const appliedPromotion = appliedPromotions[0] ?? null;
  const selectedShippingFee = shippingByStoreId[storeId]?.shippingFee ?? 0;
  const appliedDiscountAmount = appliedPromotions.reduce(
    (sum, promotion) => sum + resolveStorePromoDiscount(promotion, selectedShippingFee),
    0,
  );

  const selectedOptionId = shippingByStoreId[storeId]?.shippingOptionId ?? null;
  const selectedOption = options.find((option) => option.id === selectedOptionId) ?? null;

  // Close modals when checkout submit locks the page (adjust state during render).
  if (isSubmitting && (isShippingModalOpen || isPromotionModalOpen)) {
    setIsShippingModalOpen(false);
    setIsPromotionModalOpen(false);
  }

  useEffect(() => {
    if (options.length === 0 || selectedOptionId) return;

    const firstOption = options[0];
    if (firstOption) {
      setShipping(storeId, { shippingOptionId: firstOption.id, shippingFee: firstOption.price });
    }
  }, [options, selectedOptionId, setShipping, storeId]);

  const shippingDisabled = isSubmitting || loading || Boolean(error) || options.length === 0;

  return (
    <>
      <div className="flex w-full flex-col gap-sop-8px">
        <div
          className="flex w-full items-stretch gap-sop-20px"
          data-testid={`checkout-store-actions-${storeId}`}
        >
          <CheckoutStoreActionButton
            label="ส่วนลดร้านค้า"
            icon={<TicketSaleIcon size={{ mobile: 32 }} color="#9C6ADE" />}
            disabled={isSubmitting}
            onClick={() => setIsPromotionModalOpen(true)}
            testId={`checkout-store-discount-${storeId}`}
          >
            {appliedDiscountAmount > 0 ? (
              <span className="flex items-center gap-sop-4px">
                <CheckIcon size={{ mobile: 24 }} color="#31B953" />
                <span className="sop-body-sm-medium text-sop-system-success-500">
                  ใช้ส่วนลด {formatCheckoutPrice(appliedDiscountAmount)} แล้ว
                </span>
              </span>
            ) : (
              <span className="sop-body-sm-medium text-sop-neutral-gray-400 underline">
                เพิ่มส่วนลดร้านค้า
              </span>
            )}
          </CheckoutStoreActionButton>

          <div className="w-px shrink-0 self-stretch bg-sop-neutral-grayalpha-200" />

          <CheckoutStoreActionButton
            label="การจัดส่ง"
            icon={<TruckIcon size={{ mobile: 32 }} color="#6E76EE" />}
            disabled={shippingDisabled}
            onClick={() => setIsShippingModalOpen(true)}
            testId={`checkout-store-shipping-${storeId}`}
          >
            {loading ? (
              <span className="sop-body-sm-medium text-sop-neutral-gray-400">กำลังโหลด...</span>
            ) : error ? (
              <span className="sop-body-sm-medium text-sop-system-error-500">
                ไม่สามารถโหลดตัวเลือกจัดส่งได้
              </span>
            ) : selectedOption ? (
              <span className="sop-body-sm-medium">
                <span className="text-sop-base-black">{selectedOption.name}</span>{' '}
                <span className="text-[#6E76EE]">{formatCheckoutPrice(selectedOption.price)}</span>
              </span>
            ) : (
              <span className="sop-body-sm-medium text-sop-neutral-gray-400 underline">
                เลือกการจัดส่ง
              </span>
            )}
          </CheckoutStoreActionButton>
        </div>

        {appliedPromotions.length > 0 ? (
          <div
            className="flex flex-col gap-sop-8px"
            data-testid={`applied-store-promotions-${storeId}`}
          >
            {appliedPromotions.map((promotion) => {
              const lineDiscount = resolveStorePromoDiscount(promotion, selectedShippingFee);
              const description = formatStorePromotionDiscountLabel(lineDiscount);
              const name = promotion.name?.trim() || promotion.code;

              return (
                <div
                  key={promotion.code}
                  className={cn(
                    'flex w-full items-center gap-sop-12px rounded-sop-16px border border-sop-neutral-grayalpha-300 px-sop-12px py-sop-8px',
                    isSubmitting && 'opacity-60',
                  )}
                  data-testid="applied-store-promotion"
                >
                  <span
                    className="flex shrink-0 items-center rounded-sop-12px bg-sop-primary-200 p-sop-8px"
                    aria-hidden
                  >
                    <TicketSaleIcon color="#9C6ADE" size={{ mobile: 24, desktop: 24 }} />
                  </span>
                  <div className="min-w-0 flex-1 text-sop-primary-500">
                    <p className="line-clamp-1 sop-body-sm-medium" title={name}>
                      {name}
                    </p>
                    <p className="line-clamp-1 sop-body-xs-regular" title={description}>
                      {description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeStorePromotion(storeId, promotion.code)}
                    disabled={isSubmitting}
                    className="flex h-sop-20px w-sop-20px shrink-0 cursor-pointer items-center justify-center disabled:cursor-not-allowed"
                    aria-label={`ลบส่วนลดร้านค้า ${promotion.code}`}
                    data-testid={`remove-store-promotion-${promotion.code}`}
                  >
                    <CloseIcon color="#949495" size={{ mobile: 20, desktop: 20 }} />
                  </button>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>

      {isPromotionModalOpen ? (
        <CheckoutStorePromotionModal
          isOpen={isPromotionModalOpen}
          storeId={storeId}
          storeName={storeName}
          storeSubtotal={storeSubtotal}
          shippingFee={shippingByStoreId[storeId]?.shippingFee ?? 0}
          cartLines={cartLines}
          appliedPromotion={appliedPromotion}
          guestContactPhone={guestContactPhone}
          onClose={() => setIsPromotionModalOpen(false)}
          onConfirm={(promotion) => {
            if (promotion) {
              appendStorePromotion(storeId, promotion);
            }
          }}
        />
      ) : null}

      {isShippingModalOpen ? (
        <CheckoutShippingMethodModal
          isOpen={isShippingModalOpen}
          storeName={storeName}
          options={options}
          selectedOptionId={selectedOptionId}
          onClose={() => setIsShippingModalOpen(false)}
          onConfirm={(optionId) => {
            const option = options.find((candidate) => candidate.id === optionId);
            setShipping(storeId, {
              shippingOptionId: optionId,
              shippingFee: option?.price ?? 0,
            });
          }}
        />
      ) : null}
    </>
  );
}
