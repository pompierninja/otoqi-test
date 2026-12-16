import { describe, expect, it } from 'vitest';
import { HttpStatus } from './api.constants';
import { ApiError } from './apiError';
import { isUnauthorized } from './isUnauthorized';

const MESSAGE = 'Failed';

describe('isUnauthorized', () => {
  it('reads a 401 as the end of a session', () => {
    expect(isUnauthorized(new ApiError(HttpStatus.Unauthorized, MESSAGE))).toBe(true);
  });

  it.each([HttpStatus.Forbidden, HttpStatus.InternalServerError, HttpStatus.BadGateway])(
    'reads a %i as something else',
    (status) => {
      expect(isUnauthorized(new ApiError(status, MESSAGE))).toBe(false);
    },
  );

  it('reads a request that never reached the API as something else', () => {
    expect(isUnauthorized(new TypeError(MESSAGE))).toBe(false);
  });
});
