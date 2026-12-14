import type { Type } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module.js';
import { API_PREFIX, API_VERSION, APP_OPTIONS, configureApp } from '../src/app.setup.js';

export const API_ROOT = `/${API_PREFIX}/v${API_VERSION}`;

export async function createTestApp({
  controllers = [],
}: { controllers?: Type[] } = {}): Promise<NestExpressApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule], controllers }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>(APP_OPTIONS);
  configureApp(app);
  return app.init();
}
