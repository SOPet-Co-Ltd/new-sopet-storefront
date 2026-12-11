'use client';

import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { useCallback } from 'react';
import { useMutation, useQuery } from '@apollo/client/react';
import {
  PaymentMethodsDocument,
  AddPaymentMethodDocument,
  DeletePaymentMethodDocument,
  SetDefaultPaymentMethodDocument,
  type PaymentMethodsQuery,
  type AddPaymentMethodInput,
} from '@/lib/graphql/generated/graphql';
import { useAuth } from '@/lib/hooks/useAuth';
import { applyExclusiveDefaultPaymentMethod } from '@/lib/payment/savedPaymentMethod';

/** Widened until codegen includes SavedPaymentMethodType.psp. */
export type SavedPaymentMethod = PaymentMethodsQuery['paymentMethods'][number] & {
  psp?: string | null;
};

export { isBeamSavedPaymentMethod } from '@/lib/payment/savedPaymentMethod';

export type UsePaymentMethodsResult = {
  paymentMethods: SavedPaymentMethod[];
  loading: boolean;
  error: Error | undefined;
  refetch: () => Promise<unknown>;
  addPaymentMethod: (input: AddPaymentMethodInput) => Promise<SavedPaymentMethod | undefined>;
  deletePaymentMethod: (id: string) => Promise<boolean | undefined>;
  setDefaultPaymentMethod: (id: string) => Promise<SavedPaymentMethod | undefined>;
};

function toHookError(error: unknown): Error | undefined {
  if (!error) return undefined;
  return error as Error;
}

export function usePaymentMethods(): UsePaymentMethodsResult {
  const { isAuthenticated } = useAuth();

  const { data, loading, error, refetch } = useQuery(PaymentMethodsDocument, {
    skip: !isAuthenticated,
    // Checkout saves the card on the server after pay and does not write this cache.
    // cache-first kept an empty list, so the shopper still saw "no saved card".
    fetchPolicy: 'cache-and-network',
  });

  const [addMutation] = useMutation(AddPaymentMethodDocument);
  const [deleteMutation] = useMutation(DeletePaymentMethodDocument, {
    refetchQueries: [{ query: PaymentMethodsDocument }],
    awaitRefetchQueries: false,
  });
  const [setDefaultMutation] = useMutation(SetDefaultPaymentMethodDocument, {
    refetchQueries: [{ query: PaymentMethodsDocument }],
    awaitRefetchQueries: false,
    update(cache, { data }, { variables }) {
      const defaultId = data?.setDefaultPaymentMethod?.id ?? variables?.id;
      if (!defaultId) return;
      cache.updateQuery<PaymentMethodsQuery>({ query: PaymentMethodsDocument }, (existing) => {
        if (!existing) return existing;
        return {
          paymentMethods: applyExclusiveDefaultPaymentMethod(existing.paymentMethods, defaultId),
        };
      });
    },
  });

  const addPaymentMethod = useCallback(
    async (input: AddPaymentMethodInput) => {
      const result = await addMutation({
        variables: { input },
        refetchQueries: [{ query: PaymentMethodsDocument }],
        awaitRefetchQueries: false,
        update(cache, { data }) {
          const method = data?.addPaymentMethod;
          if (!method) {
            return;
          }
          cache.updateQuery<PaymentMethodsQuery>({ query: PaymentMethodsDocument }, (existing) => {
            if (!existing) {
              return existing;
            }
            const withoutDuplicate = existing.paymentMethods.filter(
              (item) => item.id !== method.id,
            );
            const nextMethods = method.isDefault
              ? applyExclusiveDefaultPaymentMethod([...withoutDuplicate, method], method.id)
              : [...withoutDuplicate, method];
            return { paymentMethods: nextMethods };
          });
        },
      });

      const method = result.data?.addPaymentMethod;
      if (method) {
        return method;
      }

      if (CombinedGraphQLErrors.is(result.error)) {
        throw result.error;
      }

      throw new Error('ไม่สามารถเพิ่มบัตรได้');
    },
    [addMutation],
  );

  const deletePaymentMethod = useCallback(
    async (id: string) => {
      const result = await deleteMutation({
        variables: { id },
        update(cache) {
          cache.updateQuery<PaymentMethodsQuery>({ query: PaymentMethodsDocument }, (existing) => {
            if (!existing) {
              return existing;
            }
            return {
              paymentMethods: existing.paymentMethods.filter((method) => method.id !== id),
            };
          });
        },
      });
      return result.data?.deletePaymentMethod;
    },
    [deleteMutation],
  );

  const setDefaultPaymentMethod = useCallback(
    async (id: string) => {
      const current = data?.paymentMethods.find((method) => method.id === id);
      const result = await setDefaultMutation({
        variables: { id },
        optimisticResponse: current
          ? {
              setDefaultPaymentMethod: {
                ...current,
                isDefault: true,
              },
            }
          : undefined,
      });
      return result.data?.setDefaultPaymentMethod;
    },
    [data?.paymentMethods, setDefaultMutation],
  );

  const refetchPaymentMethods = useCallback(() => refetch(), [refetch]);

  return {
    paymentMethods: data?.paymentMethods ?? [],
    loading: isAuthenticated && loading,
    error: toHookError(error),
    refetch: refetchPaymentMethods,
    addPaymentMethod,
    deletePaymentMethod,
    setDefaultPaymentMethod,
  };
}
