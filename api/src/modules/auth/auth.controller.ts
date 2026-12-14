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
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { SECOND_MS } from '../../common/constants/time.constants.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { ERROR_MESSAGES } from '../../common/errors/error-messages.js';
import { ErrorResponse } from '../../common/errors/error.response.js';
import { AUTH_ROUTE, AuthPath, REFRESH_COOKIE } from './auth.constants.js';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { TokenResponse } from './dto/token.response.js';
import { LoginThrottlerGuard } from './guards/login-throttler.guard.js';
import type { IssuedSession } from './types/issued-session.js';

@ApiTags(AUTH_ROUTE)
@Controller(AUTH_ROUTE)
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @UseGuards(LoginThrottlerGuard)
  @Post(AuthPath.Login)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Log in with an email and a password' })
  @ApiOkResponse({ type: TokenResponse, description: 'Logged in, the refresh cookie set' })
  @ApiBadRequestResponse({ type: ErrorResponse, description: 'A malformed or invalid body' })
  @ApiUnauthorizedResponse({ type: ErrorResponse, description: ERROR_MESSAGES.invalidCredentials })
  @ApiTooManyRequestsResponse({ type: ErrorResponse, description: ERROR_MESSAGES.tooManyRequests })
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
  @ApiOperation({ summary: 'Rotate the refresh cookie and issue a new access token' })
  @ApiCookieAuth()
  @ApiOkResponse({ type: TokenResponse, description: 'A new access token, the cookie rotated' })
  @ApiUnauthorizedResponse({ type: ErrorResponse, description: ERROR_MESSAGES.unauthorized })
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
  @ApiOperation({ summary: 'End the session and clear the refresh cookie' })
  @ApiCookieAuth()
  @ApiNoContentResponse({ description: 'Logged out, or there was no session to end' })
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
