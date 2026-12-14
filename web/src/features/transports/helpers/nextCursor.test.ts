import { describe, expect, it } from 'vitest';
import { nextCursor } from './nextCursor';

const CURSOR = 'eyJpZCI6IlRSUC0wNTAifQ';

describe('nextCursor', () => {
  it('reads the cursor of the next link the API writes', () => {
    expect(nextCursor(`</api/v1/transports?limit=50&cursor=${CURSOR}>; rel="next"`)).toBe(CURSOR);
  });

  it.each([
    ['no Link header', null],
    ['another relation', `</api/v1/transports?cursor=${CURSOR}>; rel="prev"`],
    ['a malformed header', `</api/v1/transports?cursor=${CURSOR}; rel="next"`],
    ['a target without a cursor', '</api/v1/transports?limit=50>; rel="next"'],
  ])('finds none in %s', (_case, link) => {
    expect(nextCursor(link)).toBeNull();
  });
});
