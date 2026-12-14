import { Module, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { ERROR_MESSAGES } from './common/errors/error-messages.js';
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js';
import { validateEnvironment } from './config/env.validation.js';
import { DatabaseModule } from './database/database.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { LOGIN_THROTTLE } from './modules/auth/auth.constants.js';
import { AuthGuard } from './modules/auth/guards/auth.guard.js';
import { PermissionsGuard } from './modules/authorization/guards/permissions.guard.js';
import { TransportsModule } from './modules/transports/transports.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    ThrottlerModule.forRoot({
      throttlers: [LOGIN_THROTTLE],
      errorMessage: ERROR_MESSAGES.tooManyRequests,
    }),
    DatabaseModule,
    AuthModule,
    TransportsModule,
  ],
  providers: [
    // Nest runs global guards in this order: who you are, then what you may do.
    { provide: APP_GUARD, useExisting: AuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
})
export class AppModule {}
