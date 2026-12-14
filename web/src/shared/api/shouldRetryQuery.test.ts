import { describe, expect, it } from 'vitest';
import { HttpStatus, MAX_QUERY_RETRIES } from './api.constants';
import { ApiError } from './apiError';
import { shouldRetryQuery } from './shouldRetryQuery';

const FIRST_FAILURE = 0;
const MESSAGE = 'Failed';

describe('shouldRetryQuery', () => {
  it.each([HttpStatus.InternalServerError, HttpStatus.BadGateway])('retries a %i', (status) => {
    expect(shouldRetryQuery(FIRST_FAILURE, new ApiError(status, MESSAGE))).toBe(true);
  });

  it('retries a request that never reached the API', () => {
    expect(shouldRetryQuery(FIRST_FAILURE, new TypeError(MESSAGE))).toBe(true);
  });

  it.each([
    HttpStatus.BadRequest,
    HttpStatus.Unauthorized,
    HttpStatus.Forbidden,
    HttpStatus.NotFound,
    HttpStatus.TooManyRequests,
  ])('does not retry a %i, which would answer the same', (status) => {
    expect(shouldRetryQuery(FIRST_FAILURE, new ApiError(status, MESSAGE))).toBe(false);
  });

  it('gives up once its retries are spent', () => {
    const serverError = new ApiError(HttpStatus.InternalServerError, MESSAGE);

    expect(shouldRetryQuery(MAX_QUERY_RETRIES - 1, serverError)).toBe(true);
    expect(shouldRetryQuery(MAX_QUERY_RETRIES, serverError)).toBe(false);
  });
});
