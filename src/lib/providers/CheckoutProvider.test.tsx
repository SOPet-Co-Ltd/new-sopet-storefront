import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { CheckoutProvider, useCheckout, type CheckoutContextValue } from './CheckoutProvider';

function CheckoutProbe({ onContext }: { onContext: (context: CheckoutContextValue) => void }) {
  const context = useCheckout();
  onContext(context);
  return (
    <div
      data-step={context.step}
      data-address={context.selectedAddressId ?? ''}
      data-promotion={context.platformPromotions.map((p) => p.code).join(',')}
      data-payment={context.paymentMethod ?? ''}
      data-shipping-count={Object.keys(context.shippingByStoreId).length}
      data-required-stores={context.requiredStoreIds.length}
    />
  );
}

function renderCheckoutProbe(onContext: (context: CheckoutContextValue) => void): {
  container: HTMLDivElement;
  root: Root;
} {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);

  act(() => {
    root.render(
      <CheckoutProvider>
        <CheckoutProbe onContext={onContext} />
      </CheckoutProvider>,
    );
  });

  return { container, root };
}

describe('CheckoutProvider', () => {
  let roots: Root[] = [];

  afterEach(() => {
    for (const root of roots) {
      act(() => {
        root.unmount();
      });
    }
    roots = [];
    document.body.innerHTML = '';
  });

  it('exposes the design-doc initial state', () => {
    let context: CheckoutContextValue | null = null;
    const { root } = renderCheckoutProbe((value) => {
      context = value;
    });
    roots.push(root);

    expect(context).not.toBeNull();
    expect(context!.step).toBe('shipping');
    expect(context!.shippingByStoreId).toEqual({});
    expect(context!.selectedAddressId).toBeNull();
    expect(context!.platformPromotions).toEqual([]);
    expect(context!.paymentMethod).toBeNull();
    expect(context!.requiredStoreIds).toEqual([]);
    expect(context!.isSubmitting).toBe(false);
  });

  it('toggles isSubmitting and clears it on reset', () => {
    let context: CheckoutContextValue | null = null;
    const { root } = renderCheckoutProbe((value) => {
      context = value;
    });
    roots.push(root);

    act(() => {
      context!.setIsSubmitting(true);
    });
    expect(context!.isSubmitting).toBe(true);

    act(() => {
      context!.reset();
    });
    expect(context!.isSubmitting).toBe(false);
  });

  it('updates step via setStep when shipping is complete for all stores', () => {
    let context: CheckoutContextValue | null = null;
    const { container, root } = renderCheckoutProbe((value) => {
      context = value;
    });
    roots.push(root);

    act(() => {
      context!.setRequiredStoreIds(['store-1']);
      context!.setShipping('store-1', { shippingOptionId: 'ship-opt-1' });
      context!.setStep('payment');
    });

    expect(container.querySelector('[data-step]')?.getAttribute('data-step')).toBe('payment');
  });

  it('blocks advancing to payment when one store lacks shipping selection', () => {
    let context: CheckoutContextValue | null = null;
    const { container, root } = renderCheckoutProbe((value) => {
      context = value;
    });
    roots.push(root);

    act(() => {
      context!.setRequiredStoreIds(['store-1', 'store-2']);
      context!.setShipping('store-1', { shippingOptionId: 'ship-opt-1' });
      context!.setStep('payment');
    });

    expect(container.querySelector('[data-step]')?.getAttribute('data-step')).toBe('shipping');
    expect(context!.canAdvanceToPayment()).toBe(false);
  });

  it('allows advancing to payment when every required store has shipping', () => {
    let context: CheckoutContextValue | null = null;
    const { root } = renderCheckoutProbe((value) => {
      context = value;
    });
    roots.push(root);

    act(() => {
      context!.setRequiredStoreIds(['store-1', 'store-2']);
      context!.setShipping('store-1', { shippingOptionId: 'ship-opt-1' });
      context!.setShipping('store-2', { shippingOptionId: 'ship-opt-2' });
    });

    expect(context!.canAdvanceToPayment()).toBe(true);

    act(() => {
      context!.setStep('payment');
    });

    expect(context!.step).toBe('payment');
  });

  it('blocks advancing to review without a payment method', () => {
    let context: CheckoutContextValue | null = null;
    const { root } = renderCheckoutProbe((value) => {
      context = value;
    });
    roots.push(root);

    act(() => {
      context!.setRequiredStoreIds(['store-1']);
      context!.setShipping('store-1', { shippingOptionId: 'ship-opt-1' });
      context!.setStep('payment');
      context!.setStep('review');
    });

    expect(context!.step).toBe('payment');
    expect(context!.canAdvanceToReview()).toBe(false);
  });

  it('stores per-store shipping via setShipping', () => {
    let context: CheckoutContextValue | null = null;
    const { container, root } = renderCheckoutProbe((value) => {
      context = value;
    });
    roots.push(root);

    act(() => {
      context!.setShipping('store-1', { shippingOptionId: 'ship-opt-1' });
    });

    expect(context!.shippingByStoreId).toEqual({
      'store-1': { shippingOptionId: 'ship-opt-1' },
    });
    expect(
      container.querySelector('[data-shipping-count]')?.getAttribute('data-shipping-count'),
    ).toBe('1');
  });

  it('keeps independent store promotions when two stores are applied', () => {
    let context: CheckoutContextValue | null = null;
    const { root } = renderCheckoutProbe((value) => {
      context = value;
    });
    roots.push(root);

    act(() => {
      context!.appendStorePromotion('store-1', {
        code: 'AUTO_A',
        name: 'Store A',
        discountAmount: 30,
      });
      context!.appendStorePromotion('store-2', {
        code: 'AUTO_B',
        name: 'Store B',
        discountAmount: 40,
      });
    });

    expect(context!.storePromotionsByStoreId['store-1']?.[0]?.code).toBe('AUTO_A');
    expect(context!.storePromotionsByStoreId['store-2']?.[0]?.code).toBe('AUTO_B');

    act(() => {
      context!.appendStorePromotion('store-2', {
        code: 'MANUAL_B',
        name: 'Manual B',
        discountAmount: 15,
      });
    });

    expect(context!.storePromotionsByStoreId['store-1']?.[0]?.code).toBe('AUTO_A');
    expect(context!.storePromotionsByStoreId['store-2']?.map((p) => p.code)).toEqual([
      'AUTO_B',
      'MANUAL_B',
    ]);
  });

  it('keeps all sibling store promotions when setStorePromotions writes N stores atomically', () => {
    let context: CheckoutContextValue | null = null;
    const { root } = renderCheckoutProbe((value) => {
      context = value;
    });
    roots.push(root);

    act(() => {
      context!.setStorePromotions({
        'store-1': [{ code: 'AUTO_A', name: 'A', discountAmount: 10 }],
        'store-2': [{ code: 'AUTO_B', name: 'B', discountAmount: 20 }],
        'store-3': [{ code: 'AUTO_C', name: 'C', discountAmount: 30 }],
      });
    });

    expect(context!.storePromotionsByStoreId['store-1']?.[0]?.code).toBe('AUTO_A');
    expect(context!.storePromotionsByStoreId['store-2']?.[0]?.code).toBe('AUTO_B');
    expect(context!.storePromotionsByStoreId['store-3']?.[0]?.code).toBe('AUTO_C');

    act(() => {
      context!.appendStorePromotion('store-2', {
        code: 'MANUAL_B',
        name: 'Manual B',
        discountAmount: 15,
      });
    });

    expect(context!.storePromotionsByStoreId['store-1']?.[0]?.code).toBe('AUTO_A');
    expect(context!.storePromotionsByStoreId['store-2']?.map((p) => p.code)).toEqual([
      'AUTO_B',
      'MANUAL_B',
    ]);
    expect(context!.storePromotionsByStoreId['store-3']?.[0]?.code).toBe('AUTO_C');
  });

  it('restores defaults when reset is called', () => {
    let context: CheckoutContextValue | null = null;
    const { container, root } = renderCheckoutProbe((value) => {
      context = value;
    });
    roots.push(root);

    act(() => {
      context!.setRequiredStoreIds(['store-1']);
      context!.setStep('review');
      context!.setShipping('store-1', { shippingOptionId: 'ship-opt-1' });
      context!.setAddress('addr-1');
      context!.addPlatformPromotion({
        code: 'SAVE10',
        name: 'SAVE10',
        discountAmount: 0,
      });
      context!.setPaymentMethod('card');
    });

    act(() => {
      context!.reset();
    });

    expect(context!.step).toBe('shipping');
    expect(context!.shippingByStoreId).toEqual({});
    expect(context!.selectedAddressId).toBeNull();
    expect(context!.platformPromotions).toEqual([]);
    expect(context!.paymentMethod).toBeNull();
    expect(context!.requiredStoreIds).toEqual([]);
    expect(container.querySelector('[data-step]')?.getAttribute('data-step')).toBe('shipping');
  });

  it('throws when useCheckout is used outside CheckoutProvider', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    roots.push(root);

    expect(() => {
      act(() => {
        root.render(<CheckoutProbe onContext={() => {}} />);
      });
    }).toThrow('useCheckout must be used within CheckoutProvider');
  });
});

describe('CheckoutProvider imports', () => {
  it('does not import Zustand', () => {
    const source = readFileSync(resolve(import.meta.dirname, 'CheckoutProvider.tsx'), 'utf8');

    expect(source).not.toMatch(/zustand/i);
  });
});
