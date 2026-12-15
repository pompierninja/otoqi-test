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
import { SessionsService } from '../sessions.service.js';
import type { UnverifiedClaims } from '../types/unverified-claims.js';

// RFC 6750: `Bearer <token>`, the scheme matched case-insensitively.
const BEARER_CREDENTIALS = /^Bearer +(\S+)$/i;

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
    const sessionId = this.verifiedSessionId(request);
    if (sessionId === null) {
      throw new UnauthorizedException(ERROR_MESSAGES.unauthorized);
    }
    // Who and which role come from the database, never the token: a demotion applies at once.
    const user = await this.sessions.liveUser(sessionId);
    if (user === null) {
      throw new UnauthorizedException(ERROR_MESSAGES.unauthorized);
    }
    request.user = { id: user.id, sessionId, role: user.role };
    return true;
  }

  private verifiedSessionId(request: Request): string | null {
    const token = bearerToken(request);
    if (token === undefined) {
      return null;
    }
    try {
      const { sid } = this.jwt.verify<UnverifiedClaims>(token);
      // A valid signature says who issued the token, not its shape; Postgres errors on a bad UUID.
      return typeof sid === 'string' && isUUID(sid) ? sid : null;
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
