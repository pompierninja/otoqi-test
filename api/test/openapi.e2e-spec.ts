import { HttpStatus, type Type } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { OpenAPIObject, OperationObject, SecuritySchemeObject } from '@nestjs/swagger';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { API_TITLE, API_VERSION, DOCS_JSON_PATH, DOCS_PATH } from '../src/app.constants.js';
import { ErrorResponse } from '../src/common/errors/error.response.js';
import { AUTH_ROUTE, AuthPath, REFRESH_COOKIE } from '../src/modules/auth/auth.constants.js';
import { TokenResponse } from '../src/modules/auth/dto/token.response.js';
import { createTestApp } from './app.factory.js';
import { authPath } from './helpers.js';

// Any origin will do: the page's scripts must resolve to the same one.
const DOCS_PAGE = new URL(`/${DOCS_PATH}`, 'http://localhost');
const HTML_MEDIA_TYPE = 'text/html';
const JAVASCRIPT_MEDIA_TYPE = /^(text|application)\/javascript$/;
const JSON_MEDIA_TYPE = 'application/json';
const SCHEMA_REF = '#/components/schemas/';
const CONTENT_SECURITY_POLICY = 'Content-Security-Policy';
// helmet's default: scripts from the page's own origin only, and no inline script.
const SAME_ORIGIN_SCRIPTS = "script-src 'self'";
const SCRIPT_TAG = /<script\b[^>]*>/g;
const SCRIPT_SOURCE = /\bsrc=["']([^"']+)["']/;
const ANY_STRING: unknown = expect.any(String);

const BEARER_SCHEME = {
  type: 'http',
  scheme: 'bearer',
  bearerFormat: 'JWT',
} satisfies SecuritySchemeObject;
const REFRESH_COOKIE_SCHEME = {
  type: 'apiKey',
  in: 'cookie',
  name: REFRESH_COOKIE.name,
} satisfies SecuritySchemeObject;

const jsonBodyOf = ({ name }: Type) => ({
  description: ANY_STRING,
  content: { [JSON_MEDIA_TYPE]: { schema: { $ref: `${SCHEMA_REF}${name}` } } },
});
const TOKEN = jsonBodyOf(TokenResponse);
const ERROR = jsonBodyOf(ErrorResponse);
const NO_BODY = { description: ANY_STRING };

const AUTH_OPERATIONS = {
  [AuthPath.Login]: {
    schemes: [],
    responses: {
      [HttpStatus.OK]: TOKEN,
      [HttpStatus.BAD_REQUEST]: ERROR,
      [HttpStatus.UNAUTHORIZED]: ERROR,
      [HttpStatus.TOO_MANY_REQUESTS]: ERROR,
    },
  },
  [AuthPath.Refresh]: {
    schemes: [REFRESH_COOKIE_SCHEME],
    responses: { [HttpStatus.OK]: TOKEN, [HttpStatus.UNAUTHORIZED]: ERROR },
  },
  [AuthPath.Logout]: {
    schemes: [REFRESH_COOKIE_SCHEME],
    responses: { [HttpStatus.NO_CONTENT]: NO_BODY },
  },
} satisfies Record<AuthPath, unknown>;

describe('openapi', () => {
  let app: NestExpressApplication;

  const get = (path: string) => request(app.getHttpServer()).get(path);
  const readDocument = async () =>
    (await get(`/${DOCS_JSON_PATH}`).expect(HttpStatus.OK)).body as OpenAPIObject;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves the OpenAPI document', async () => {
    const { info } = await readDocument();

    expect(info).toMatchObject({ title: API_TITLE, version: API_VERSION });
  });

  it.each(Object.values(AuthPath))('documents every auth route: %s', async (path) => {
    const { schemes, responses } = AUTH_OPERATIONS[path];

    const document = await readDocument();

    const operation = document.paths[authPath(path)]?.post;
    expect(operation).toMatchObject({ tags: [AUTH_ROUTE], summary: ANY_STRING });
    expect(operation?.responses).toEqual(responses);
    expect(securitySchemesOf(document, operation)).toEqual(schemes);
  });

  it('declares the bearer and the refresh cookie security schemes', async () => {
    const { components } = await readDocument();

    expect(Object.values(components?.securitySchemes ?? {})).toEqual(
      expect.arrayContaining([BEARER_SCHEME, REFRESH_COOKIE_SCHEME]),
    );
  });

  it('serves Swagger UI', async () => {
    const page = await get(DOCS_PAGE.pathname);

    expect(page.status).toBe(HttpStatus.OK);
    expect(page.type).toBe(HTML_MEDIA_TYPE);
    expect(page.get(CONTENT_SECURITY_POLICY)?.split(';')).toContain(SAME_ORIGIN_SCRIPTS);
    const scripts = [...page.text.matchAll(SCRIPT_TAG)].map(([tag]) => scriptUrl(tag));
    expect(scripts).not.toHaveLength(0);
    for (const script of scripts) {
      expect(script.origin).toBe(DOCS_PAGE.origin);
      const response = await get(script.pathname);
      expect(response.status).toBe(HttpStatus.OK);
      // nosniff, from helmet too, blocks a script served under any other type.
      expect(response.type).toMatch(JAVASCRIPT_MEDIA_TYPE);
    }
  });
});

// The schemes an operation's security requirements name, as the document declares them.
function securitySchemesOf({ components }: OpenAPIObject, operation?: OperationObject) {
  return (operation?.security ?? []).flatMap((requirement) =>
    Object.keys(requirement).map((name) => components?.securitySchemes?.[name]),
  );
}

function scriptUrl(tag: string): URL {
  const source = SCRIPT_SOURCE.exec(tag)?.[1];
  if (source === undefined) {
    throw new Error(`An inline script, which the CSP blocks: ${tag}`);
  }
  return new URL(source, DOCS_PAGE);
}
