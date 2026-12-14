import { describe, expect, it } from 'vitest';
import { HttpStatus } from '../../../shared/api/api.constants';
import { ApiError } from '../../../shared/api/apiError';
import { AUTH_ERRORS } from '../auth.copy';
import { loginErrorMessage } from './loginErrorMessage';

const SERVER_MESSAGE = 'Invalid credentials';
const NETWORK_FAILURE = 'Failed to fetch';

describe('loginErrorMessage', () => {
  it.each([
    [HttpStatus.BadRequest, AUTH_ERRORS.invalidCredentials],
    [HttpStatus.Unauthorized, AUTH_ERRORS.invalidCredentials],
    [HttpStatus.TooManyRequests, AUTH_ERRORS.tooManyAttempts],
    [HttpStatus.InternalServerError, AUTH_ERRORS.generic],
  ])('maps a %i to "%s"', (status, message) => {
    expect(loginErrorMessage(new ApiError(status, SERVER_MESSAGE))).toBe(message);
  });

  it('gives the generic message when the request never reached the API', () => {
    expect(loginErrorMessage(new TypeError(NETWORK_FAILURE))).toBe(AUTH_ERRORS.generic);
  });
});
