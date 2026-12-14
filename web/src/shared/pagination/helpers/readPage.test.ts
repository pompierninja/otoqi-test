import { describe, expect, it } from 'vitest';
import { LINK_HEADER, TOTAL_COUNT_HEADER } from '../pagination.constants';
import { readPage } from './readPage';

const ROWS = [{ id: 'TRP-001' }, { id: 'TRP-002' }];
const TOTAL = 230;
const CURSOR = 'eyJpZCI6IlRSUC0wNTAifQ';

describe('readPage', () => {
  it('reads the rows from the body, the total and the next cursor from the headers', () => {
    const headers = new Headers({
      [TOTAL_COUNT_HEADER]: String(TOTAL),
      [LINK_HEADER]: `</api/v1/transports?cursor=${CURSOR}>; rel="next"`,
    });

    expect(readPage({ body: ROWS, headers })).toEqual({
      items: ROWS,
      total: TOTAL,
      nextCursor: CURSOR,
    });
  });

  it('has no next cursor on the last page', () => {
    const headers = new Headers({ [TOTAL_COUNT_HEADER]: String(ROWS.length) });

    expect(readPage({ body: ROWS, headers }).nextCursor).toBeNull();
  });
});
