import { createHash, randomBytes } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { REFRESH_SECRET_BYTES, REFRESH_SECRET_ENCODING, SESSION_TTL_MS } from './auth.constants.js';
import type { Account } from './types/account.js';
import type { SessionSecret } from './types/session-secret.js';

// The secret carries 256 random bits: a fast hash leaves nothing to guess.
const REFRESH_HASH_ALGORITHM = 'sha256';

@Injectable()
export class SessionsService {
  private readonly logger = new Logger(SessionsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string): Promise<SessionSecret> {
    const secret = generateSecret();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    const { id } = await this.prisma.session.create({
      data: { user_id: userId, refresh_hash: hashSecret(secret), expires_at: expiresAt },
      select: { id: true },
    });
    return { sessionId: id, secret, expiresAt, userId };
  }

  /** The user behind a session neither revoked nor expired, or null: who a request acts as. */
  liveUser(sessionId: string): Promise<Account | null> {
    // Read from the user's side: one statement, where a nested select from the session sends two.
    return this.prisma.user.findFirst({
      where: { sessions: { some: { id: sessionId, ...liveAt(new Date()) } } },
      select: { id: true, role: true },
    });
  }

  /** Moves a live session to a new secret; a stale secret revokes the session as a stolen copy. */
  async rotate(sessionId: string, secret: string): Promise<SessionSecret | null> {
    const nextSecret = generateSecret();
    // Compare-and-set: only the current secret of a live session moves it to the next one.
    const [rotated] = await this.prisma.session.updateManyAndReturn({
      where: { id: sessionId, refresh_hash: hashSecret(secret), ...liveAt(new Date()) },
      data: { refresh_hash: hashSecret(nextSecret) },
      select: { user_id: true, expires_at: true },
    });
    if (!rotated) {
      // Not the current secret: if the session still lives, a rotated copy has come back.
      await this.revokeIfLive(sessionId);
      return null;
    }
    return {
      sessionId,
      secret: nextSecret,
      expiresAt: rotated.expires_at,
      userId: rotated.user_id,
    };
  }

  async revoke(sessionId: string, secret: string): Promise<void> {
    const now = new Date();
    await this.prisma.session.updateMany({
      where: { id: sessionId, refresh_hash: hashSecret(secret), ...liveAt(now) },
      data: { revoked_at: now },
    });
  }

  private async revokeIfLive(sessionId: string): Promise<void> {
    const now = new Date();
    const [revoked] = await this.prisma.session.updateManyAndReturn({
      where: { id: sessionId, ...liveAt(now) },
      data: { revoked_at: now },
      select: { user_id: true },
    });
    if (revoked) {
      this.logger.warn(
        `Refresh secret reused: session ${sessionId} of user ${revoked.user_id} revoked`,
      );
    }
  }
}

function generateSecret(): string {
  return randomBytes(REFRESH_SECRET_BYTES).toString(REFRESH_SECRET_ENCODING);
}

function hashSecret(secret: string) {
  return createHash(REFRESH_HASH_ALGORITHM).update(secret).digest();
}

/** The where clause of a session neither revoked nor expired at that instant. */
function liveAt(now: Date) {
  return { revoked_at: null, expires_at: { gt: now } } satisfies Prisma.SessionWhereInput;
}
