import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Response } from 'express';
import { Public } from '../../common/decorators/public.decorator.js';
import { ERROR_MESSAGES } from '../../common/errors/error-messages.js';
import { AUTH_ROUTE, AuthPath, REFRESH_COOKIE, SECOND_MS } from './auth.constants.js';
import { AuthService, type IssuedSession } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import type { TokenResponse } from './dto/token.response.js';

@Controller(AUTH_ROUTE)
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post(AuthPath.Login)
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() { email, password }: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<TokenResponse> {
    const session = await this.auth.login(email, password);
    if (!session) {
      throw new UnauthorizedException(ERROR_MESSAGES.invalidCredentials);
    }
    setRefreshCookie(response, session);
    return session.response;
  }
}

function setRefreshCookie(response: Response, { cookieValue, expiresAt }: IssuedSession): void {
  // Max-Age counts whole seconds: rounded up, the cookie never ends before its session.
  const maxAge = Math.ceil((expiresAt.getTime() - Date.now()) / SECOND_MS) * SECOND_MS;
  response.cookie(REFRESH_COOKIE.name, cookieValue, { ...REFRESH_COOKIE.options, maxAge });
}
