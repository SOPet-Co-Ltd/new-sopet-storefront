'use client';

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { GuestCheckoutFormState } from '@/lib/checkout/guestCheckoutValidation';
import {
  clearGuestCheckoutRemember,
  loadGuestCheckoutRemember,
} from '@/lib/checkout/guestCheckoutRemember';

/**
 * One-shot guest form hydrate from localStorage after a prior successful guest order.
 * No-op while auth is loading or when the shopper is authenticated.
 * After logout, drop account prefill and any pre-login draft instead of restoring them.
 */
export function useGuestCheckoutRememberHydration(
  isAuthenticated: boolean,
  authLoading: boolean,
  setGuestForm: Dispatch<SetStateAction<GuestCheckoutFormState>>,
): boolean {
  const didHydrateRef = useRef(false);
  const wasAuthenticatedRef = useRef(false);
  const [guestRememberHydrated, setGuestRememberHydrated] = useState(false);

  useEffect(() => {
    if (authLoading || isAuthenticated) {
      if (isAuthenticated) {
        wasAuthenticatedRef.current = true;
      }
      return;
    }

    // AF-ADDR-15: logout must leave the checkout form empty — no account phones,
    // and no contact/address typed before this login.
    if (wasAuthenticatedRef.current) {
      wasAuthenticatedRef.current = false;
      didHydrateRef.current = true;
      clearGuestCheckoutRemember();
      setGuestForm((prev) => blankGuestCheckoutForm(prev));
      setGuestRememberHydrated(true);
      return;
    }

    if (didHydrateRef.current) {
      return;
    }

    didHydrateRef.current = true;
    const remembered = loadGuestCheckoutRemember();
    if (remembered?.form) {
      setGuestForm((prev) => ({ ...prev, ...remembered.form }));
    }
    setGuestRememberHydrated(true);
  }, [authLoading, isAuthenticated, setGuestForm]);

  if (authLoading) {
    return false;
  }
  if (isAuthenticated) {
    return true;
  }
  return guestRememberHydrated;
}

function blankGuestCheckoutForm(prev: GuestCheckoutFormState): GuestCheckoutFormState {
  return {
    ...prev,
    contactPhone: '',
    recipientFullName: '',
    recipientPhone: '',
    address: '',
    district: '',
    subDistrict: '',
    province: '',
    postalCode: '',
    addressLine2: '',
    email: '',
    notes: '',
  };
}
