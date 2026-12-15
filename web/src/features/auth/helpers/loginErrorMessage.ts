import { HttpStatus } from '../../../shared/api/api.constants';
import { ApiError } from '../../../shared/api/apiError';
import { AUTH_ERRORS } from '../auth.copy';

/** The login form's message for a failure, by status: a 400 or a 401 reads as wrong credentials. */
export function loginErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return AUTH_ERRORS.generic;
  }
  switch (error.status) {
    case HttpStatus.BadRequest:
    case HttpStatus.Unauthorized:
      return AUTH_ERRORS.invalidCredentials;
    case HttpStatus.TooManyRequests:
      return AUTH_ERRORS.tooManyAttempts;
    default:
      return AUTH_ERRORS.generic;
  }
}
