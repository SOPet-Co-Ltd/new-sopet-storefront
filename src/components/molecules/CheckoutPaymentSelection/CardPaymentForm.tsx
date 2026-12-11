'use client';

import { Checkbox } from '@/components/atoms/Checkbox';
import { Input } from '@/components/atoms/Input';
import type { CheckoutCardFormState } from './checkoutCardPaymentBridge';
import {
  formatCardName,
  formatCardNumber,
  formatCvv,
  formatExpiry,
  getCvvLength,
  getCvvPlaceholder,
} from './paymentFormat';

export type CheckoutCardFieldErrors = Partial<
  Record<keyof CheckoutCardFormState, string | null | undefined>
>;

type CardPaymentFormProps = {
  value: CheckoutCardFormState;
  onChange: (next: CheckoutCardFormState) => void;
  error?: string | null;
  fieldErrors?: CheckoutCardFieldErrors;
  saveCardChecked?: boolean;
  onSaveCardChange?: (checked: boolean) => void;
  showSaveCardCheckbox?: boolean;
  saveCardLabel?: string;
  /** When false, hide the CVV field (save-card-only flows that never send CVV). */
  showCvv?: boolean;
  disabled?: boolean;
};

export function CardPaymentForm({
  value,
  onChange,
  error,
  fieldErrors,
  saveCardChecked = false,
  onSaveCardChange,
  showSaveCardCheckbox = false,
  saveCardLabel = 'ตั้งเป็นค่าเริ่มต้น',
  showCvv = true,
  disabled = false,
}: CardPaymentFormProps) {
  const updateField = <K extends keyof CheckoutCardFormState>(
    field: K,
    fieldValue: CheckoutCardFormState[K],
  ) => {
    onChange({ ...value, [field]: fieldValue });
  };

  return (
    <div data-testid="checkout-card-payment-form" className="flex flex-col gap-sop-12px">
      <div className="flex flex-col gap-sop-16px">
        <Input
          isRequire
          title="หมายเลขบัตร"
          size="md"
          variant="bordered"
          placeholder="0000-1111-0000-1111"
          inputMode="numeric"
          autoComplete="cc-number"
          data-testid="card-number-input"
          disabled={disabled}
          state={fieldErrors?.cardNumber ? 'error' : 'default'}
          description={fieldErrors?.cardNumber ?? undefined}
          value={value.cardNumber}
          onChange={(event) => {
            const cardNumber = formatCardNumber(event.target.value);
            onChange({
              ...value,
              cardNumber,
              cvv: formatCvv(value.cvv, cardNumber),
            });
          }}
        />

        <Input
          isRequire
          title="ชื่อบนบัตร"
          size="md"
          variant="bordered"
          placeholder="จันจิรา เอสโอเพ็ท"
          autoComplete="cc-name"
          data-testid="card-name-input"
          disabled={disabled}
          state={fieldErrors?.cardName ? 'error' : 'default'}
          description={fieldErrors?.cardName ?? undefined}
          value={value.cardName}
          onChange={(event) => updateField('cardName', formatCardName(event.target.value))}
        />
      </div>

      <div className="flex flex-col gap-sop-16px">
        <Input
          isRequire
          title="วันหมดอายุ"
          size="md"
          variant="bordered"
          placeholder="MM/YY"
          inputMode="numeric"
          autoComplete="cc-exp"
          data-testid="card-expiry-input"
          disabled={disabled}
          state={fieldErrors?.expiry ? 'error' : 'default'}
          description={fieldErrors?.expiry ?? undefined}
          value={value.expiry}
          onChange={(event) => updateField('expiry', formatExpiry(event.target.value))}
        />

        {showCvv ? (
          <Input
            isRequire
            title="รหัส CVV"
            size="md"
            variant="bordered"
            placeholder={getCvvPlaceholder(value.cardNumber)}
            inputMode="numeric"
            autoComplete="cc-csc"
            data-testid="card-cvv-input"
            disabled={disabled}
            state={fieldErrors?.cvv ? 'error' : 'default'}
            description={fieldErrors?.cvv ?? undefined}
            value={value.cvv}
            maxLength={getCvvLength(value.cardNumber)}
            onChange={(event) =>
              updateField('cvv', formatCvv(event.target.value, value.cardNumber))
            }
          />
        ) : null}
      </div>

      {showSaveCardCheckbox ? (
        <label className="flex items-center gap-sop-12px">
          <Checkbox
            checked={saveCardChecked}
            disabled={disabled}
            onChange={(checked) => onSaveCardChange?.(checked)}
            aria-label={saveCardLabel}
          />
          <span className="whitespace-nowrap sop-body-sm-regular text-sop-neutral-gray-200">
            {saveCardLabel}
          </span>
        </label>
      ) : null}

      {error ? <p className="sop-body-xs-regular text-sop-system-error-400">{error}</p> : null}
    </div>
  );
}
