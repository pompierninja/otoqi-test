import { describe, expect, it } from 'vitest';
import { HttpStatus } from '../../../shared/api/api.constants';
import { ApiError } from '../../../shared/api/apiError';
import { LoginFailure } from '../types/loginFailure';
import { loginFailureOf } from './loginFailureOf';

const SERVER_MESSAGE = 'Invalid credentials';
const NETWORK_FAILURE = 'Failed to fetch';

describe('loginFailureOf', () => {
  it.each([
    [HttpStatus.BadRequest, LoginFailure.InvalidCredentials],
    [HttpStatus.Unauthorized, LoginFailure.InvalidCredentials],
    [HttpStatus.TooManyRequests, LoginFailure.TooManyAttempts],
    [HttpStatus.InternalServerError, LoginFailure.Unknown],
  ])('reads a %i as %s', (status, failure) => {
    expect(loginFailureOf(new ApiError(status, SERVER_MESSAGE))).toBe(failure);
  });

  it('reads a request that never reached the API as unknown', () => {
    expect(loginFailureOf(new TypeError(NETWORK_FAILURE))).toBe(LoginFailure.Unknown);
  });
});
