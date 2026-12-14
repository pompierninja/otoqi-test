import { describe, expect, it } from 'vitest';
import { PAGE_SIZE } from '../transports.constants';
import { PAGINATION_COPY } from '../transports.copy';
import { rangeLabel } from './rangeLabel';

// Two full pages and a short third one.
const LAST_PAGE_ROWS = 20;
const TOTAL = 2 * PAGE_SIZE + LAST_PAGE_ROWS;
// Rows that left the second page since it was asked for, while the total kept counting them.
const ROWS_LEFT = 10;

describe('rangeLabel', () => {
  it('counts the first page from one', () => {
    expect(rangeLabel(0, PAGE_SIZE, TOTAL)).toBe(PAGINATION_COPY.range(1, PAGE_SIZE, TOTAL));
  });

  it('counts a later page on from the pages before it', () => {
    expect(rangeLabel(1, PAGE_SIZE, TOTAL)).toBe(
      PAGINATION_COPY.range(PAGE_SIZE + 1, 2 * PAGE_SIZE, TOTAL),
    );
  });

  it('ends a short last page at its last row', () => {
    expect(rangeLabel(2, LAST_PAGE_ROWS, TOTAL)).toBe(
      PAGINATION_COPY.range(2 * PAGE_SIZE + 1, TOTAL, TOTAL),
    );
  });

  it('ends a page at the rows it holds, whatever the total says', () => {
    const rows = PAGE_SIZE - ROWS_LEFT;

    expect(rangeLabel(1, rows, TOTAL)).toBe(
      PAGINATION_COPY.range(PAGE_SIZE + 1, PAGE_SIZE + rows, TOTAL),
    );
  });
});
