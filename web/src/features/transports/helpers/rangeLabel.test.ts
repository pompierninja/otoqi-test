import { describe, expect, it } from 'vitest';
import { PAGE_SIZE } from '../transports.constants';
import { PAGINATION_COPY } from '../transports.copy';
import { rangeLabel } from './rangeLabel';

const TOTAL = 2 * PAGE_SIZE + 20;

describe('rangeLabel', () => {
  it('counts the first page from one', () => {
    expect(rangeLabel(0, TOTAL)).toBe(PAGINATION_COPY.range(1, PAGE_SIZE, TOTAL));
  });

  it('counts a later page on from the pages before it', () => {
    expect(rangeLabel(1, TOTAL)).toBe(PAGINATION_COPY.range(PAGE_SIZE + 1, 2 * PAGE_SIZE, TOTAL));
  });

  it('ends the last page at the total', () => {
    expect(rangeLabel(2, TOTAL)).toBe(PAGINATION_COPY.range(2 * PAGE_SIZE + 1, TOTAL, TOTAL));
  });

  it('ends a single short page at the total', () => {
    const total = PAGE_SIZE - 1;

    expect(rangeLabel(0, total)).toBe(PAGINATION_COPY.range(1, total, total));
  });
});
