import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAfter } from './useAfter';

const DELAY_MS = 300;

describe('useAfter', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('turns true once the delay has passed, not before', () => {
    const { result } = renderHook(() => useAfter(DELAY_MS));

    act(() => {
      vi.advanceTimersByTime(DELAY_MS - 1);
    });
    expect(result.current).toBe(false);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe(true);
  });

  it('leaves no timer behind once unmounted', () => {
    const { unmount } = renderHook(() => useAfter(DELAY_MS));

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
