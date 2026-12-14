import { describe, expect, it } from 'vitest';
import { nextCursor } from './nextCursor';

const CURSOR = 'eyJpZCI6IlRSUC0wNTAifQ';

describe('nextCursor', () => {
  it.each([
    ['root-relative', `</api/v1/transports?limit=50&cursor=${CURSOR}>; rel="next"`],
    ['path-relative', `<transports?cursor=${CURSOR}>; rel="next"`],
    ['an unquoted, capitalised relation', `</api/v1/transports?cursor=${CURSOR}>; rel=Next`],
    [
      'among other links',
      `</api/v1/transports?cursor=back>; rel="prev", </api/v1/transports?cursor=${CURSOR}>; rel="next last"`,
    ],
  ])('reads the cursor of a next link (%s)', (_case, link) => {
    expect(nextCursor(link)).toBe(CURSOR);
  });

  it.each([
    ['no Link header', null],
    ['no next relation', `</api/v1/transports?cursor=${CURSOR}>; rel="prev"`],
  ])('finds none without a link (%s)', (_case, link) => {
    expect(nextCursor(link)).toBeNull();
  });
});
