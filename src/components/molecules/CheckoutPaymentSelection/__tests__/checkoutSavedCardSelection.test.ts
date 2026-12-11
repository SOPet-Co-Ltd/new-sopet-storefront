import { describe, expect, it } from 'vitest';
import {
  reconcileSavedCardSelectionAfterListChange,
  resolveDefaultSavedCardId,
} from '../checkoutSavedCardSelection';

const card = (overrides: {
  id: string;
  isDefault: boolean;
  lastFour?: string;
  psp?: string | null;
}) => ({
  id: overrides.id,
  brand: 'visa',
  lastFour: overrides.lastFour ?? '1111',
  expiryMonth: 12,
  expiryYear: 2030,
  isDefault: overrides.isDefault,
  psp: overrides.psp ?? 'beam',
  type: 'card',
});

describe('reconcileSavedCardSelectionAfterListChange', () => {
  it('returns null when the selected card still exists', () => {
    const methods = [card({ id: 'pm-1', isDefault: true })];
    expect(reconcileSavedCardSelectionAfterListChange(methods, 'pm-1')).toBeNull();
  });

  it('returns null when nothing is selected', () => {
    const methods = [card({ id: 'pm-1', isDefault: true })];
    expect(reconcileSavedCardSelectionAfterListChange(methods, null)).toBeNull();
  });

  it('switches to new-card form when the last saved card was deleted', () => {
    expect(reconcileSavedCardSelectionAfterListChange([], 'pm-deleted')).toEqual({
      selectedSavedCardId: null,
      cardEntryMode: 'new',
      shouldClearCvv: true,
    });
  });

  it('selects another saved card when the selected card was deleted', () => {
    const methods = [
      card({ id: 'pm-old', isDefault: true, lastFour: '4242' }),
      card({ id: 'pm-new', isDefault: false, lastFour: '1111' }),
    ];
    expect(reconcileSavedCardSelectionAfterListChange(methods, 'pm-deleted')).toEqual({
      selectedSavedCardId: 'pm-old',
      cardEntryMode: 'saved',
      shouldClearCvv: true,
    });
  });
});

describe('resolveDefaultSavedCardId', () => {
  it('prefers the default flag, then the first usable card', () => {
    const methods = [card({ id: 'pm-1', isDefault: false }), card({ id: 'pm-2', isDefault: true })];
    expect(resolveDefaultSavedCardId(methods)).toBe('pm-2');
  });
});
