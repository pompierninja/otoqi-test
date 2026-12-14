import { HttpStatus, MAX_QUERY_RETRIES } from './api.constants';
import { ApiError } from './apiError';

// A network failure or a server error may pass on a later try; a 4xx would answer the same.
export function shouldRetryQuery(failureCount: number, error: Error): boolean {
  if (failureCount >= MAX_QUERY_RETRIES) {
    return false;
  }
  const isServerError = error instanceof ApiError && error.status >= HttpStatus.InternalServerError;
  return isServerError || error instanceof TypeError;
}
