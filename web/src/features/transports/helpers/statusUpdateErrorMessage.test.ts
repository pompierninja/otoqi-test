import { describe, expect, it } from 'vitest';
import { HttpStatus } from '../../../shared/api/api.constants';
import { ApiError } from '../../../shared/api/apiError';
import { STATUS_UPDATE_ERRORS } from '../transports.copy';
import { statusUpdateErrorMessage } from './statusUpdateErrorMessage';

const SERVER_MESSAGE = 'Transport not found';
const NETWORK_FAILURE = 'Failed to fetch';

describe('statusUpdateErrorMessage', () => {
  it.each([
    [HttpStatus.Forbidden, STATUS_UPDATE_ERRORS.forbidden],
    [HttpStatus.NotFound, STATUS_UPDATE_ERRORS.notFound],
    [HttpStatus.InternalServerError, STATUS_UPDATE_ERRORS.generic],
  ])('maps a %i to "%s"', (status, message) => {
    expect(statusUpdateErrorMessage(new ApiError(status, SERVER_MESSAGE))).toBe(message);
  });

  it('gives the generic message when the request never reached the API', () => {
    expect(statusUpdateErrorMessage(new TypeError(NETWORK_FAILURE))).toBe(
      STATUS_UPDATE_ERRORS.generic,
    );
  });
});
