import { HttpStatus, type Type } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type {
  OpenAPIObject,
  OperationObject,
  ParameterObject,
  SecuritySchemeObject,
} from '@nestjs/swagger';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  API_ROOT,
  API_TITLE,
  API_VERSION,
  DOCS_JSON_PATH,
  DOCS_PATH,
} from '../src/app.constants.js';
import { ErrorResponse } from '../src/common/errors/error.response.js';
import { Prisma } from '../src/generated/prisma/client.js';
import { Country, TransportStatus } from '../src/generated/prisma/enums.js';
import { AUTH_ROUTE, AuthPath, REFRESH_COOKIE } from '../src/modules/auth/auth.constants.js';
import { TokenResponse } from '../src/modules/auth/dto/token.response.js';
import type { ListTransportsQuery } from '../src/modules/transports/dto/list-transports.query.js';
import { TransportResponse } from '../src/modules/transports/dto/transport.response.js';
import { UpdateTransportStatusDto } from '../src/modules/transports/dto/update-transport-status.dto.js';
import {
  DEFAULT_PAGE_SIZE,
  DEFAULT_SORT,
  LINK_HEADER,
  MAX_PAGE_SIZE,
  MIN_PAGE_SIZE,
  SORT_FIELDS,
  TOTAL_COUNT_HEADER,
  TRANSPORT_ID_PARAM,
  TRANSPORTS_ROUTE,
} from '../src/modules/transports/transports.constants.js';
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

const schemaOf = ({ name }: Type) => ({ $ref: `${SCHEMA_REF}${name}` });
const jsonBodyOf = (schema: object) => ({
  description: ANY_STRING,
  content: { [JSON_MEDIA_TYPE]: { schema } },
});
const TOKEN = jsonBodyOf(schemaOf(TokenResponse));
const ERROR = jsonBodyOf(schemaOf(ErrorResponse));
const TRANSPORT = jsonBodyOf(schemaOf(TransportResponse));
const TRANSPORTS = {
  ...jsonBodyOf({ type: 'array', items: schemaOf(TransportResponse) }),
  headers: {
    [TOTAL_COUNT_HEADER]: { description: ANY_STRING, schema: { type: 'integer' } },
    [LINK_HEADER]: { description: ANY_STRING, schema: { type: 'string' } },
  },
};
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

const TRANSPORTS_PATH = `${API_ROOT}/${TRANSPORTS_ROUTE}`;
// OpenAPI writes a path parameter in braces, where the route writes `:id`.
const TRANSPORT_PATH = `${TRANSPORTS_PATH}/{${TRANSPORT_ID_PARAM}}`;

const listParameter = (name: keyof ListTransportsQuery, schema: object) =>
  ({ name, in: 'query', required: false, schema }) satisfies ParameterObject;
const enumSchema = (values: object) => ({ type: 'string', enum: Object.values(values) });

const TRANSPORT_OPERATIONS = [
  {
    name: 'list',
    path: TRANSPORTS_PATH,
    method: 'get',
    parameters: [
      listParameter('status', enumSchema(TransportStatus)),
      listParameter('country', enumSchema(Country)),
      listParameter('sort', { ...enumSchema(SORT_FIELDS), default: DEFAULT_SORT }),
      listParameter('order', { ...enumSchema(Prisma.SortOrder), default: Prisma.SortOrder.asc }),
      listParameter('limit', {
        type: 'integer',
        minimum: MIN_PAGE_SIZE,
        maximum: MAX_PAGE_SIZE,
        default: DEFAULT_PAGE_SIZE,
      }),
      { ...listParameter('cursor', { type: 'string' }), description: ANY_STRING },
    ],
    requestBody: undefined,
    responses: {
      [HttpStatus.OK]: TRANSPORTS,
      [HttpStatus.BAD_REQUEST]: ERROR,
      [HttpStatus.UNAUTHORIZED]: ERROR,
      [HttpStatus.FORBIDDEN]: ERROR,
    },
  },
  {
    name: 'status update',
    path: TRANSPORT_PATH,
    method: 'patch',
    parameters: [
      { name: TRANSPORT_ID_PARAM, in: 'path', required: true, schema: { type: 'string' } },
    ],
    requestBody: {
      required: true,
      content: { [JSON_MEDIA_TYPE]: { schema: schemaOf(UpdateTransportStatusDto) } },
    },
    responses: {
      [HttpStatus.OK]: TRANSPORT,
      [HttpStatus.BAD_REQUEST]: ERROR,
      [HttpStatus.UNAUTHORIZED]: ERROR,
      [HttpStatus.FORBIDDEN]: ERROR,
      [HttpStatus.NOT_FOUND]: ERROR,
    },
  },
] as const;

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

  it.each(TRANSPORT_OPERATIONS)(
    'documents both transport routes: $name',
    async ({ path, method, parameters, requestBody, responses }) => {
      const document = await readDocument();

      const operation = document.paths[path]?.[method];
      expect(operation).toMatchObject({ tags: [TRANSPORTS_ROUTE], summary: ANY_STRING });
      expect(operation?.parameters).toEqual(parameters);
      expect(operation?.requestBody).toEqual(requestBody);
      expect(operation?.responses).toEqual(responses);
      expect(securitySchemesOf(document, operation)).toEqual([BEARER_SCHEME]);
    },
  );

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
