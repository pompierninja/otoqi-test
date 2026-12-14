import { type NestApplicationOptions, VersioningType } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';

export const API_PREFIX = 'api';
export const API_VERSION = '1';
export const CACHE_CONTROL_HEADER = 'Cache-Control';
export const NO_STORE = 'no-store';
// Cloud Run's front end appends the client address to X-Forwarded-For.
const TRUSTED_PROXY_HOPS = 1;

export const APP_OPTIONS = { bodyParser: false } satisfies NestApplicationOptions;

export function configureApp(app: NestExpressApplication): void {
  app.setGlobalPrefix(API_PREFIX);
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: API_VERSION });
  app.use(helmet());
  app.use(preventCaching);
  app.use(cookieParser());
  // Registered last, so a body it rejects still gets the headers above.
  app.useBodyParser('json');
  app.set('trust proxy', TRUSTED_PROXY_HOPS);
  app.enableShutdownHooks();
}

function preventCaching(_request: Request, response: Response, next: NextFunction): void {
  response.setHeader(CACHE_CONTROL_HEADER, NO_STORE);
  next();
}
