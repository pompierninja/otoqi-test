import { HttpStatus } from './api.constants';
import { ApiError } from './apiError';

/** Whether the API refused the credentials: the one answer that says a session is over. */
export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === HttpStatus.Unauthorized;
}
