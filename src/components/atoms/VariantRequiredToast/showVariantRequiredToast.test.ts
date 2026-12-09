import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  showVariantRequiredToast,
  VARIANT_REQUIRED_TOAST_MESSAGE,
} from './showVariantRequiredToast';

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
  },
}));

describe('showVariantRequiredToast', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows the catalog variant-required message as an error toast', () => {
    showVariantRequiredToast();

    expect(toast.error).toHaveBeenCalledWith(VARIANT_REQUIRED_TOAST_MESSAGE, {
      id: 'variant-required',
      duration: 4000,
    });
    expect(VARIANT_REQUIRED_TOAST_MESSAGE).toBe('กรุณาเลือกสินค้า');
  });
});
