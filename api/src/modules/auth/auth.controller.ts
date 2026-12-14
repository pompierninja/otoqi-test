import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { Public } from '../../common/decorators/public.decorator.js';
import { ERROR_MESSAGES } from '../../common/errors/error-messages.js';
import { SECOND_MS } from '../../common/constants/time.constants.js';
import { AUTH_ROUTE, AuthPath, REFRESH_COOKIE } from './auth.constants.js';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import type { TokenResponse } from './dto/token.response.js';
import type { IssuedSession } from './types/issued-session.js';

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

  @Public()
  @Post(AuthPath.Refresh)
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<TokenResponse> {
    const session = await this.auth.refresh(readRefreshCookie(request));
    if (!session) {
      throw new UnauthorizedException(ERROR_MESSAGES.unauthorized);
    }
    setRefreshCookie(response, session);
    return session.response;
  }

  @Public()
  @Post(AuthPath.Logout)
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const cookieValue = readRefreshCookie(request);
    // No cookie in, no Set-Cookie out: a cross-site POST cannot log anyone out.
    if (cookieValue === undefined) {
      return;
    }
    await this.auth.logout(cookieValue);
    response.clearCookie(REFRESH_COOKIE.name, REFRESH_COOKIE.options);
  }
}

// cookie-parser turns a `j:` value into JSON: only a string can be a refresh token.
function readRefreshCookie(request: Request): string | undefined {
  const value: unknown = request.cookies[REFRESH_COOKIE.name];
  return typeof value === 'string' ? value : undefined;
}

function setRefreshCookie(response: Response, { cookieValue, expiresAt }: IssuedSession): void {
  // Max-Age counts whole seconds: rounded up, the cookie never ends before its session.
  const maxAge = Math.ceil((expiresAt.getTime() - Date.now()) / SECOND_MS) * SECOND_MS;
  response.cookie(REFRESH_COOKIE.name, cookieValue, { ...REFRESH_COOKIE.options, maxAge });
}
