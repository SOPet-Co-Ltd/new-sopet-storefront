import { afterEach, describe, expect, it } from 'vitest';
import {
  consumePendingZeroResultSearchQuery,
  rememberZeroResultSearchQuery,
} from './pendingZeroResultQuery';

describe('pendingZeroResultSearchQuery', () => {
  afterEach(() => {
    sessionStorage.clear();
  });

  it('remembers and consumes a zero-result query once', () => {
    rememberZeroResultSearchQuery('ยาหมัดแมว');
    expect(consumePendingZeroResultSearchQuery()).toBe('ยาหมัดแมว');
    expect(consumePendingZeroResultSearchQuery()).toBeNull();
  });
});
