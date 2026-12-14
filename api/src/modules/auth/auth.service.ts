import { randomUUID } from 'node:crypto';
import { Injectable, type OnModuleInit } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { hash, verify } from 'argon2';
import { PrismaService } from '../../database/prisma.service.js';
import { permissionsOf } from '../authorization/role-permissions.js';
import { ACCESS_TOKEN_TTL_SECONDS, ARGON2_OPTIONS } from './auth.constants.js';
import { formatRefreshToken, parseRefreshToken } from './refresh-token.js';
import { SessionsService } from './sessions.service.js';
import type { AccessTokenClaims } from './types/access-token-claims.js';
import type { Account } from './types/account.js';
import type { IssuedSession } from './types/issued-session.js';
import type { SessionSecret } from './types/session-secret.js';

@Injectable()
export class AuthService implements OnModuleInit {
  private dummyPasswordHash: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly sessions: SessionsService,
  ) {}

  async onModuleInit(): Promise<void> {
    this.dummyPasswordHash = await hash(randomUUID(), ARGON2_OPTIONS);
  }

  async login(email: string, password: string): Promise<IssuedSession | null> {
    const account = await this.verifyCredentials(email, password);
    if (!account) {
      return null;
    }
    const session = await this.sessions.create(account.id);
    return this.issue(account, session);
  }

  async refresh(cookieValue: string | undefined): Promise<IssuedSession | null> {
    const presented = parseRefreshToken(cookieValue);
    if (!presented) {
      return null;
    }
    const rotated = await this.sessions.rotate(presented.sessionId, presented.secret);
    if (!rotated) {
      return null;
    }
    const account = await this.readAccount(rotated.userId);
    return this.issue(account, rotated);
  }

  async logout(cookieValue: string): Promise<void> {
    const presented = parseRefreshToken(cookieValue);
    if (!presented) {
      return;
    }
    await this.sessions.revoke(presented.sessionId, presented.secret);
  }

  private async verifyCredentials(email: string, password: string): Promise<Account | null> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, role: true, password_hash: true },
    });
    // An unknown email is verified too, against a hash nobody knows, so both failures take as long.
    const passwordMatches = await verify(user?.password_hash ?? this.dummyPasswordHash, password);
    if (!user || !passwordMatches) {
      return null;
    }
    return { id: user.id, role: user.role };
  }

  // The role comes from the database at every refresh, so a demotion reaches the next token.
  private readAccount(userId: string): Promise<Account> {
    return this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { id: true, role: true },
    });
  }

  private issue(account: Account, session: SessionSecret): IssuedSession {
    return {
      response: {
        token: this.signAccessToken(account, session.sessionId),
        role: account.role,
        expires_in: ACCESS_TOKEN_TTL_SECONDS,
        permissions: permissionsOf(account.role),
      },
      cookieValue: formatRefreshToken(session),
      expiresAt: session.expiresAt,
    };
  }

  private signAccessToken(account: Account, sessionId: string): string {
    const claims: AccessTokenClaims = { user_id: account.id, role: account.role, sid: sessionId };
    return this.jwt.sign(claims);
  }
}
