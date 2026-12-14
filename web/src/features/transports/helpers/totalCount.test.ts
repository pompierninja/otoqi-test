import { describe, expect, it } from 'vitest';
import { InvalidTotalCountError } from '../api/invalidTotalCountError';
import { TOTAL_COUNT_HEADER } from '../transports.constants';
import { totalCount } from './totalCount';

const TOTAL = 230;

describe('totalCount', () => {
  it.each([
    [String(TOTAL), TOTAL],
    [String(0), 0],
  ])('reads %s as a count', (header, count) => {
    expect(totalCount(new Headers({ [TOTAL_COUNT_HEADER]: header }))).toBe(count);
  });

  it('fails when the header is absent', () => {
    expect(() => totalCount(new Headers())).toThrow(InvalidTotalCountError);
  });

  it.each(['abc', '-1', '1.5'])('fails on "%s", which is no count', (header) => {
    expect(() => totalCount(new Headers({ [TOTAL_COUNT_HEADER]: header }))).toThrow(
      InvalidTotalCountError,
    );
  });
});
