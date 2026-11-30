'use client';

import { useApolloClient } from '@apollo/client/react';
import { useMutation, useQuery } from '@apollo/client/react';
import {
  createContext,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  MeDocument,
  ReactivateAccountDocument,
  SendCustomerOtpDocument,
  VerifyCustomerOtpDocument,
  ChangeCustomerPhoneDocument,
  type CustomerAuthPayload,
  type CustomerProfile,
  type SendCustomerOtpPayload,
} from '@/lib/graphql/generated/graphql';
import { clearTokens, hasClientSession, setOnAuthFailure } from '@/lib/graphql/authLink';
import { clearAutoApplyAttempted } from '@/lib/checkout/autoApplyOnceGate';
import { clearGuestCheckoutRemember } from '@/lib/checkout/guestCheckoutRemember';
import { getSessionId } from '@/lib/session';

export type AuthContextValue = {
  customer: CustomerProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  pendingDeletion: boolean;
  sendOtp: (phone: string) => Promise<SendCustomerOtpPayload>;
  verifyOtp: (phone: string, code: string) => Promise<CustomerAuthPayload>;
  changeCustomerPhone: (phone: string, code: string) => Promise<CustomerAuthPayload>;
  reactivateAccount: (token: string) => Promise<void>;
  logout: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const apolloClient = useApolloClient();
  const [hasToken, setHasToken] = useState(false);
  const hadSessionRef = useRef(false);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    hadSessionRef.current = hasToken;
  }, [hasToken]);
  const [pendingDeletion, setPendingDeletion] = useState(false);

  useLayoutEffect(() => {
    // Client-only: companion cookie (sopet_auth) is readable; HttpOnly JWTs are not.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHasToken(hasClientSession());
    setIsAuthReady(true);
  }, []);

  const { data, loading, refetch } = useQuery(MeDocument, {
    skip: !hasToken,
  });

  const [sendOtpMutation] = useMutation(SendCustomerOtpDocument);
  const [verifyOtpMutation] = useMutation(VerifyCustomerOtpDocument);
  const [changeCustomerPhoneMutation] = useMutation(ChangeCustomerPhoneDocument);
  const [reactivateAccountMutation] = useMutation(ReactivateAccountDocument);

  const customer = data?.me?.customer ?? null;
  const isAuthenticated = hasToken;
  const isLoading = !isAuthReady || (hasToken && loading);

  const logout = useCallback(async () => {
    clearGuestCheckoutRemember();
    await clearTokens();
    setHasToken(false);
    setPendingDeletion(false);
    await apolloClient.clearStore();
  }, [apolloClient]);

  const handleAuthFailure = useCallback(() => {
    // Guest 401s (e.g. navbar UnreadCount) must not wipe local guest checkout prefill.
    if (hadSessionRef.current) {
      clearGuestCheckoutRemember();
    }
    void clearTokens();
    setHasToken(false);
    setPendingDeletion(false);
  }, []);

  useEffect(() => {
    setOnAuthFailure(handleAuthFailure);

    return () => {
      setOnAuthFailure(() => {
        void clearTokens();
      });
    };
  }, [handleAuthFailure]);

  const sendOtp = useCallback(
    async (phone: string): Promise<SendCustomerOtpPayload> => {
      const result = await sendOtpMutation({
        variables: { input: { phone } },
      });

      if (result.error) {
        throw result.error;
      }

      if (!result.data?.sendCustomerOtp) {
        throw new Error('ส่งรหัส OTP ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
      }

      return result.data.sendCustomerOtp;
    },
    [sendOtpMutation],
  );

  const verifyOtp = useCallback(
    async (phone: string, code: string): Promise<CustomerAuthPayload> => {
      const sessionId = getSessionId() ?? undefined;
      const result = await verifyOtpMutation({
        variables: { input: { phone, code, sessionId } },
      });

      if (result.error) {
        throw result.error;
      }

      const payload = result.data?.verifyCustomerOtp;
      if (!payload) {
        throw new Error('รหัส OTP ไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
      }

      if (payload.pendingDeletion) {
        setPendingDeletion(true);
        return payload;
      }

      if (payload.tokens) {
        // HttpOnly cookies set by BFF; companion flag marks the client session.
        setHasToken(true);
        setPendingDeletion(false);
        clearAutoApplyAttempted();
        await refetch();
      }

      return payload;
    },
    [verifyOtpMutation, refetch],
  );

  const changeCustomerPhone = useCallback(
    async (phone: string, code: string): Promise<CustomerAuthPayload> => {
      const result = await changeCustomerPhoneMutation({
        variables: { input: { phone, code } },
      });

      if (result.error) {
        throw result.error;
      }

      const payload = result.data?.changeCustomerPhone;
      if (!payload?.tokens) {
        throw new Error('ไม่สามารถเปลี่ยนเบอร์โทรศัพท์ได้ กรุณาลองใหม่อีกครั้ง');
      }

      setHasToken(true);
      setPendingDeletion(false);
      clearAutoApplyAttempted();
      await refetch();

      return payload;
    },
    [changeCustomerPhoneMutation, refetch],
  );

  const reactivateAccount = useCallback(
    async (token: string): Promise<void> => {
      const result = await reactivateAccountMutation({
        variables: { input: { reactivationToken: token } },
      });

      if (result.error) {
        throw result.error;
      }

      const payload = result.data?.reactivateAccount;
      if (!payload?.tokens) {
        throw new Error('ไม่สามารถเปิดใช้งานบัญชีได้ กรุณาลองใหม่อีกครั้ง');
      }

      setHasToken(true);
      setPendingDeletion(false);
      clearAutoApplyAttempted();
      await refetch();
    },
    [reactivateAccountMutation, refetch],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      customer,
      isAuthenticated,
      isLoading,
      pendingDeletion,
      sendOtp,
      verifyOtp,
      changeCustomerPhone,
      reactivateAccount,
      logout,
    }),
    [
      customer,
      isAuthenticated,
      isLoading,
      pendingDeletion,
      sendOtp,
      verifyOtp,
      changeCustomerPhone,
      reactivateAccount,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
