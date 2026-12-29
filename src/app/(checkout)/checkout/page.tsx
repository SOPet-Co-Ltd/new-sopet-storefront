'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { CheckoutErrorToast } from '@/components/atoms/CheckoutErrorToast/CheckoutErrorToast';
import { CheckoutMobileBottomBar } from '@/components/molecules/CheckoutMobileBottomBar/CheckoutMobileBottomBar';
import { CheckoutProcessingShield } from '@/components/molecules/CheckoutProcessingShield/CheckoutProcessingShield';
import { CheckoutPaymentSelection } from '@/components/molecules/CheckoutPaymentSelection/CheckoutPaymentSelection';
import { CheckoutSummarySection } from '@/components/molecules/CheckoutSummarySection/CheckoutSummarySection';
import { CheckoutPromotionSection } from '@/components/sections/CheckoutPromotionSection/CheckoutPromotionSection';
import { CheckoutAutoApplyController } from '@/components/sections/CheckoutSection/CheckoutAutoApplyController';
import { CheckoutStackPreviewController } from '@/components/sections/CheckoutSection/CheckoutStackPreviewController';
import { CheckoutSection } from '@/components/sections/CheckoutSection/CheckoutSection';
import {
  useCheckoutSubmit,
  type AddressSubmitContext,
} from '@/components/sections/CheckoutSection/useCheckoutSubmit';
import { cartLineToAnalyticsItem, trackBeginCheckout } from '@/lib/analytics';
import type {
  GuestCheckoutField,
  GuestCheckoutFormState,
} from '@/lib/checkout/guestCheckoutValidation';
import { useGuestCheckoutRememberHydration } from '@/lib/checkout/useGuestCheckoutRememberHydration';
import { clearBuyNowCheckout } from '@/lib/checkout/buyNowCheckout';
import {
  holdCheckoutSelectionPinForLogin,
  releaseCheckoutSelectionPinOnLeave,
} from '@/lib/checkout/checkoutSelectionPin';
import { CHECKOUT_PRICE_CHANGED_MESSAGE } from '@/lib/checkout/refreshCheckoutPrices';
import { useRefreshCheckoutPrices } from '@/lib/checkout/useRefreshCheckoutPrices';
import { clearAutoApplyAttempted } from '@/lib/checkout/autoApplyOnceGate';
import { clearPendingCheckout, getPendingCheckout } from '@/lib/checkout/pendingCheckout';
import { useAddresses } from '@/lib/hooks/useAddresses';
import { useAuth } from '@/lib/hooks/useAuth';
import { useCheckoutCardPaymentReady } from '@/lib/hooks/useCheckoutCardPaymentReady';
import {
  BUY_NOW_CHECKOUT_MODE,
  useCheckoutCartSelection,
} from '@/lib/hooks/useCheckoutCartSelection';
import { isPaymentOrderCompletedInSession } from '@/lib/payment/paymentRouteClosed';
import { useCheckout } from '@/lib/providers/CheckoutProvider';

const EMPTY_GUEST_FORM: GuestCheckoutFormState = {
  contactPhone: '',
  recipientFullName: '',
  recipientPhone: '',
  address: '',
  district: '',
  subDistrict: '',
  province: '',
  postalCode: '',
  email: '',
};

const FORM_FIELD_TO_ERROR_KEY: Partial<Record<keyof GuestCheckoutFormState, GuestCheckoutField>> = {
  contactPhone: 'guestPhone',
  recipientPhone: 'recipientPhone',
  recipientFullName: 'recipientName',
  address: 'address',
  district: 'district',
  subDistrict: 'subDistrict',
  province: 'province',
  postalCode: 'postalCode',
  email: 'email',
};

/** Bumps on each checkout mount so Strict Mode remount can cancel a deferred leave-reset. */
let checkoutPageResetGeneration = 0;

function CheckoutPageReset() {
  const { reset } = useCheckout();

  useEffect(() => {
    const generation = ++checkoutPageResetGeneration;
    return () => {
      // Defer so React Strict Mode remount (same generation bump) cancels this wipe.
      // Without this, cleanup reset() clears auto-applied promos while the once-gate
      // stays set — first checkout visit looks like auto-apply never ran.
      queueMicrotask(() => {
        if (generation === checkoutPageResetGeneration) {
          reset();
          // Leaving checkout clears applied promos — also clear once-gate so a return
          // visit with the same cart can auto-apply again.
          clearAutoApplyAttempted();
          // Keep buy-now in sessionStorage so logo → Back still shows that item
          // (iss-0107). Cart checkout without ?mode=buy-now still clears it below.
          // Login keeps the guest line pin. Any other leave ends this checkout.
          releaseCheckoutSelectionPinOnLeave();
        }
      });
    };
  }, [reset]);

  return null;
}

export default function CheckoutPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isBuyNowMode = searchParams.get('mode') === BUY_NOW_CHECKOUT_MODE;
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { selectedItemCount, selectedItems, selectedSubtotal, loading } =
    useCheckoutCartSelection();
  const refreshCheckoutPrices = useRefreshCheckoutPrices();
  const { setAddress } = useCheckout();
  const {
    addresses,
    loading: addressesLoading,
    error: addressesError,
    createAddress,
    refetch: refetchAddresses,
  } = useAddresses();
  const beginCheckoutTrackedRef = useRef(false);
  const priceRefreshOnceRef = useRef(false);

  // iss-0080: cart is cache-first, and buy-now keeps the price from the product
  // page. Re-read the catalog once checkout is showing lines so the summary is
  // not the price from when the cart was first loaded.
  useEffect(() => {
    if (loading || priceRefreshOnceRef.current || selectedItemCount === 0) {
      return;
    }
    priceRefreshOnceRef.current = true;
    void refreshCheckoutPrices().then((result) => {
      if (result?.priceChanged) {
        toast.warning(CHECKOUT_PRICE_CHANGED_MESSAGE);
      }
    });
  }, [loading, refreshCheckoutPrices, selectedItemCount]);

  // Cart checkout must not reuse a stale buy-now session from a closed tab.
  useEffect(() => {
    if (!isBuyNowMode) {
      clearBuyNowCheckout();
    }
  }, [isBuyNowMode]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest('a[href]');
      if (!anchor) return;
      const href = anchor.getAttribute('href') ?? '';
      if (href === '/login' || href.startsWith('/login/') || href.startsWith('/login?')) {
        holdCheckoutSelectionPinForLogin();
      }
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  useEffect(() => {
    if (loading || beginCheckoutTrackedRef.current || selectedItems.length === 0) {
      return;
    }
    beginCheckoutTrackedRef.current = true;
    trackBeginCheckout({
      value: selectedSubtotal,
      items: selectedItems.map(cartLineToAnalyticsItem),
    });
  }, [loading, selectedItems, selectedSubtotal]);

  const [guestForm, setGuestForm] = useState<GuestCheckoutFormState>(EMPTY_GUEST_FORM);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<GuestCheckoutField, string>>>({});
  const [showFieldErrors, setShowFieldErrors] = useState(false);
  const [saveAddressChecked, setSaveAddressChecked] = useState(true);

  const guestIdentityReady = useGuestCheckoutRememberHydration(
    isAuthenticated,
    authLoading,
    setGuestForm,
  );

  const addressSubmitContext = useMemo<AddressSubmitContext>(
    () => ({
      createAddress,
      refetchAddresses,
      setAddress,
      saveAddressChecked,
      setFieldErrors,
      setShowFieldErrors,
      addressQueryError: addressesError,
      addressQueryLoading: addressesLoading,
      addressCount: addresses.length,
    }),
    [
      addresses.length,
      addressesError,
      addressesLoading,
      createAddress,
      refetchAddresses,
      saveAddressChecked,
      setAddress,
    ],
  );

  const { handleSubmit, isSubmitting, canSubmit, submitError } = useCheckoutSubmit(guestForm, {
    addressSubmitContext,
  });
  const cardPaymentReady = useCheckoutCardPaymentReady();
  const canPay = canSubmit && cardPaymentReady;

  const handleGuestFormChange = (field: keyof GuestCheckoutFormState, value: string) => {
    setGuestForm((prev) => ({ ...prev, [field]: value }));

    if (showFieldErrors) {
      const errorKey = FORM_FIELD_TO_ERROR_KEY[field];
      if (errorKey) {
        setFieldErrors((prev) => {
          if (!prev[errorKey]) return prev;
          const next = { ...prev };
          delete next[errorKey];
          return next;
        });
      }
    }
  };

  // A pending payment only resumes when there is nothing selected to check out —
  // customers with selected items can always start a new order.
  useEffect(() => {
    if (loading) {
      return;
    }

    const pendingCheckout = getPendingCheckout();

    if (pendingCheckout && selectedItemCount === 0) {
      if (isPaymentOrderCompletedInSession(pendingCheckout.orderId)) {
        clearPendingCheckout();
        router.replace(`/thank-you/${pendingCheckout.orderId}`);
        return;
      }
      router.replace(`/payment/${pendingCheckout.paymentId}`);
      return;
    }

    if (selectedItemCount === 0) {
      router.replace('/cart');
    }
  }, [loading, router, selectedItemCount]);

  if (!loading && selectedItemCount === 0 && !isSubmitting) {
    return null;
  }

  return (
    <>
      <div data-testid="checkout-page" aria-busy={isSubmitting || undefined}>
        <CheckoutPageReset />
        <CheckoutAutoApplyController
          guestContactPhone={guestForm.contactPhone}
          guestIdentityReady={isAuthenticated || guestIdentityReady}
        />
        <CheckoutStackPreviewController guestContactPhone={guestForm.contactPhone} />
        <CheckoutErrorToast />
        <div className="lg:px-sop-80px flex flex-col px-0 pb-28 md:pb-0 lg:pb-sop-80px lg:pt-sop-20px">
          <div className="flex w-full flex-col gap-sop-16px xl:flex-row xl:items-start xl:gap-sop-20px">
            <div className="min-w-0 flex-1">
              <CheckoutSection
                guestForm={guestForm}
                guestContactPhone={guestForm.contactPhone}
                onGuestFormChange={handleGuestFormChange}
                fieldErrors={fieldErrors}
                showFieldErrors={showFieldErrors}
                saveAddressChecked={saveAddressChecked}
                onSaveAddressPreferenceChange={setSaveAddressChecked}
              />
            </div>

            <div className="flex w-full shrink-0 flex-col gap-sop-12px px-sop-16px pb-sop-40px xl:w-[413px] xl:px-0 xl:pt-[60px]">
              <CheckoutPromotionSection guestContactPhone={guestForm.contactPhone} />
              <CheckoutPaymentSelection />
              <CheckoutSummarySection
                onSubmit={handleSubmit}
                isSubmitting={isSubmitting}
                canSubmit={canPay}
                submitError={submitError}
              />
            </div>
          </div>
        </div>
        <CheckoutMobileBottomBar
          onSubmit={handleSubmit}
          isSubmitting={isSubmitting}
          canSubmit={canPay}
          submitError={submitError}
        />
      </div>
      {isSubmitting ? <CheckoutProcessingShield /> : null}
    </>
  );
}
