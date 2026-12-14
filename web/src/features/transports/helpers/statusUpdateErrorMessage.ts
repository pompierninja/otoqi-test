import { HttpStatus } from '../../../shared/api/api.constants';
import { ApiError } from '../../../shared/api/apiError';
import { STATUS_UPDATE_ERRORS } from '../transports.copy';

export function statusUpdateErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return STATUS_UPDATE_ERRORS.generic;
  }
  switch (error.status) {
    case HttpStatus.Forbidden:
      return STATUS_UPDATE_ERRORS.forbidden;
    case HttpStatus.NotFound:
      return STATUS_UPDATE_ERRORS.notFound;
    default:
      return STATUS_UPDATE_ERRORS.generic;
  }
}
