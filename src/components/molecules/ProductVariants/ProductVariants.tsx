'use client';

import { cn } from '@/lib/utils';
import {
  buildOptionGroups,
  formatOptionLabel,
  type VariantOptions,
} from '@/components/organisms/ProductDetailsVariantSelection/variantUtils';
import type { ProductDetail } from '@/lib/hooks/useProduct';

type ProductVariantsProps = {
  product: ProductDetail;
  selectedOptions: VariantOptions;
  onOptionChange: (optionKey: string, value: string) => void;
  findVariantStock: (candidateOptions: VariantOptions) => number;
  /** Draw unselected option chips in the error color after a purchase attempt. */
  highlightMissing?: boolean;
};

export function ProductVariants({
  product,
  selectedOptions,
  onOptionChange,
  findVariantStock,
  highlightMissing = false,
}: ProductVariantsProps) {
  const optionGroups = buildOptionGroups(product.variants);

  return (
    <div className="flex flex-col gap-4">
      {Object.entries(optionGroups).map(([optionKey, values]) => {
        const fieldsetId = `variant-${optionKey}`;

        return (
          <div key={optionKey} className="flex flex-col gap-2">
            <p id={`${fieldsetId}-label`} className="text-sm font-medium text-sop-neutral-gray-400">
              {formatOptionLabel(optionKey)}
            </p>
            <fieldset
              className="flex min-w-0 flex-wrap gap-2.5"
              aria-labelledby={`${fieldsetId}-label`}
            >
              <legend className="sr-only">เลือก{formatOptionLabel(optionKey)}</legend>
              {values.map((value) => {
                const isSelected = selectedOptions[optionKey] === value;
                const candidateOptions = { ...selectedOptions, [optionKey]: value };
                const isDisabled = findVariantStock(candidateOptions) <= 0;
                const inputId = `${fieldsetId}-${value}`;
                const showMissing = highlightMissing && !isSelected;

                return (
                  <label
                    key={value}
                    htmlFor={inputId}
                    data-variant-missing={showMissing ? 'true' : undefined}
                    className={cn(
                      'inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-sop-12px px-5 py-2 text-sm transition-all',
                      isSelected
                        ? 'border-2 border-sop-primary-500 bg-sop-primary-100 font-medium text-sop-primary-500 shadow-xs'
                        : showMissing
                          ? 'border-2 border-sop-system-error-400 bg-sop-system-error-100 font-medium text-sop-system-error-500'
                          : 'border border-transparent bg-sop-neutral-gray-500 text-sop-neutral-gray-200 hover:bg-sop-neutral-grayalpha-100',
                      isDisabled && 'cursor-not-allowed opacity-40',
                    )}
                  >
                    <input
                      type="radio"
                      id={inputId}
                      name={`variant-option-${optionKey}`}
                      value={value}
                      checked={isSelected}
                      disabled={isDisabled}
                      onChange={() => onOptionChange(optionKey, value)}
                      className="sr-only"
                      aria-label={`${formatOptionLabel(optionKey)}: ${value}`}
                    />
                    <span>{value}</span>
                  </label>
                );
              })}
            </fieldset>
          </div>
        );
      })}
    </div>
  );
}
