import { Injectable, type OnApplicationShutdown, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import type { EnvironmentVariables } from '../config/environment-variables.js';
import { PrismaClient } from '../generated/prisma/client.js';
import { DB_POOL_SIZE } from './database.constants.js';
import { databaseUrl } from './database-url.js';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnApplicationShutdown {
  constructor(config: ConfigService<EnvironmentVariables, true>) {
    const connectionString = databaseUrl({
      DATABASE_HOST: config.get('DATABASE_HOST', { infer: true }),
      DATABASE_PORT: config.get('DATABASE_PORT', { infer: true }),
      DATABASE_USER: config.get('DATABASE_USER', { infer: true }),
      DATABASE_PASSWORD: config.get('DATABASE_PASSWORD', { infer: true }),
      DATABASE_NAME: config.get('DATABASE_NAME', { infer: true }),
    });
    super({ adapter: new PrismaPg({ connectionString, max: DB_POOL_SIZE }) });
  }

  async onModuleInit(): Promise<void> {
    // $connect() opens nothing through a driver adapter: one query proves the settings at boot.
    await this.$queryRaw`SELECT 1`;
  }

  // Nest closes the HTTP server between the destroy and shutdown hooks: a request still running keeps the pool.
  async onApplicationShutdown(): Promise<void> {
    await this.$disconnect();
  }
}
