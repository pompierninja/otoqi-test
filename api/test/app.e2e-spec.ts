import { BadRequestException, Controller, Get, HttpStatus, Logger } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { API_ROOT, CACHE_CONTROL_HEADER, NO_STORE } from '../src/app.constants.js';
import { Public } from '../src/common/decorators/public.decorator.js';
import { ERROR_MESSAGES } from '../src/common/errors/error-messages.js';
import { createTestApp } from './app.factory.js';

const UNKNOWN_PATH = 'no-such-route';
const VALIDATION_FAILURE_PATH = 'validation-failure';
const UNEXPECTED_FAILURE_PATH = 'unexpected-failure';
const VALIDATION_MESSAGES = ['email must be an email', 'password should not be empty'];
const INTERNAL_DETAIL = 'database unreachable at 10.0.0.12';
const ANY_STRING: unknown = expect.any(String);
const ERROR_BODY = { error: ANY_STRING };

@Public()
@Controller()
class FailingController {
  @Get(VALIDATION_FAILURE_PATH)
  failValidation(): never {
    throw new BadRequestException(VALIDATION_MESSAGES);
  }

  @Get(UNEXPECTED_FAILURE_PATH)
  failUnexpectedly(): never {
    throw new Error(INTERNAL_DETAIL);
  }
}

describe('application', () => {
  let app: NestExpressApplication;

  const getUnknownRoute = () => request(app.getHttpServer()).get(`${API_ROOT}/${UNKNOWN_PATH}`);
  const postMalformedJson = () =>
    request(app.getHttpServer()).post(`${API_ROOT}/${UNKNOWN_PATH}`).type('json').send('{bad');

  beforeAll(async () => {
    app = await createTestApp({ controllers: [FailingController] });
  });

  afterAll(async () => {
    await app.close();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('answers an unknown route with 404 and an error body', async () => {
    const response = await getUnknownRoute();

    expect(response.status).toBe(HttpStatus.NOT_FOUND);
    expect(response.body).toEqual(ERROR_BODY);
  });

  it.each([
    { name: 'an unknown route', send: getUnknownRoute },
    { name: 'a body the parser rejects', send: postMalformedJson },
  ])('sets Cache-Control no-store on $name', async ({ send }) => {
    const response = await send();

    expect(response.get(CACHE_CONTROL_HEADER)).toBe(NO_STORE);
  });

  it('answers malformed JSON with 400 and an error body', async () => {
    const response = await postMalformedJson();

    expect(response.status).toBe(HttpStatus.BAD_REQUEST);
    expect(response.body).toEqual(ERROR_BODY);
  });

  it("answers a body the parser refuses with the parser's status", async () => {
    const response = await request(app.getHttpServer())
      .post(`${API_ROOT}/${UNKNOWN_PATH}`)
      .type('application/json; charset=latin1')
      .send('{}');

    expect(response.status).toBe(HttpStatus.UNSUPPORTED_MEDIA_TYPE);
    expect(response.body).toEqual(ERROR_BODY);
  });

  it('does not expose X-Powered-By', async () => {
    const response = await getUnknownRoute();

    expect(response.get('X-Powered-By')).toBeUndefined();
  });

  it('joins validation messages into one error', async () => {
    const response = await request(app.getHttpServer()).get(
      `${API_ROOT}/${VALIDATION_FAILURE_PATH}`,
    );

    expect(response.status).toBe(HttpStatus.BAD_REQUEST);
    expect(response.body).toEqual({
      error: 'email must be an email; password should not be empty',
    });
  });

  it('answers an unexpected error with a generic 500 and logs it', async () => {
    const logError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    const response = await request(app.getHttpServer()).get(
      `${API_ROOT}/${UNEXPECTED_FAILURE_PATH}`,
    );

    expect(response.status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(response.body).toEqual({ error: ERROR_MESSAGES.internal });
    expect(logError).toHaveBeenCalledWith(expect.objectContaining({ message: INTERNAL_DETAIL }));
  });
});
