import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JsonWebTokenError, JwtService } from '@nestjs/jwt';
import { isUUID } from 'class-validator';
import type { Request } from 'express';
import { IS_PUBLIC_KEY } from '../../../common/decorators/public.decorator.js';
import { ERROR_MESSAGES } from '../../../common/errors/error-messages.js';
import { Role } from '../../../generated/prisma/enums.js';
import { SessionsService } from '../sessions.service.js';
import type { AccessTokenClaims } from '../types/access-token-claims.js';
import type { UnverifiedClaims } from '../types/unverified-claims.js';

// RFC 6750: `Bearer <token>`, the scheme matched case-insensitively.
const BEARER_CREDENTIALS = /^Bearer +(\S+)$/i;
const ROLES: readonly unknown[] = Object.values(Role);

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly sessions: SessionsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_KEY, targets)) {
      return true;
    }
    const request = context.switchToHttp().getRequest<Request>();
    const claims = this.verifyAccessToken(request);
    if (!claims || !(await this.sessions.isLive(claims.sid))) {
      throw new UnauthorizedException(ERROR_MESSAGES.unauthorized);
    }
    request.user = { id: claims.user_id, sessionId: claims.sid, role: claims.role };
    return true;
  }

  private verifyAccessToken(request: Request): AccessTokenClaims | null {
    const token = bearerToken(request);
    if (token === undefined) {
      return null;
    }
    try {
      return checkClaims(this.jwt.verify<UnverifiedClaims>(token));
    } catch (error) {
      // Expired, forged, malformed or signed with another algorithm: a refusal, not a failure.
      if (error instanceof JsonWebTokenError) {
        return null;
      }
      throw error;
    }
  }
}

function bearerToken(request: Request): string | undefined {
  const match = BEARER_CREDENTIALS.exec(request.headers.authorization ?? '');
  return match?.[1];
}

// A valid signature says who issued the token, not its shape: an unknown role would be a 500.
function checkClaims({ user_id, role, sid }: UnverifiedClaims): AccessTokenClaims | null {
  if (typeof user_id !== 'string' || !isRole(role) || typeof sid !== 'string' || !isUUID(sid)) {
    return null;
  }
  return { user_id, role, sid };
}

function isRole(value: unknown): value is Role {
  return ROLES.includes(value);
}
