import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { showVariantRequiredToast } from './showVariantRequiredToast';
import { ERROR_CODES } from '@/lib/errors/errorCodes';
import { ERROR_MESSAGES } from '@/lib/errors/errorMessages';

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

    expect(toast.error).toHaveBeenCalledWith(ERROR_MESSAGES[ERROR_CODES.VARIANT_REQUIRED], {
      id: 'variant-required',
      duration: 4000,
    });
  });
});
