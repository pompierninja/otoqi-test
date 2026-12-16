import { HttpStatus } from '../../../shared/api/api.constants';
import { ApiError } from '../../../shared/api/apiError';
import { LoginFailure } from '../types/loginFailure';

/** What a failed sign-in was, by status: a 400 or a 401 reads as wrong credentials. */
export function loginFailureOf(error: unknown): LoginFailure {
  if (!(error instanceof ApiError)) {
    return LoginFailure.Unknown;
  }
  switch (error.status) {
    case HttpStatus.BadRequest:
    case HttpStatus.Unauthorized:
      return LoginFailure.InvalidCredentials;
    case HttpStatus.TooManyRequests:
      return LoginFailure.TooManyAttempts;
    default:
      return LoginFailure.Unknown;
  }
}
