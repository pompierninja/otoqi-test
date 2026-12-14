import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { REFRESH_SECRET_BYTES, REFRESH_SECRET_ENCODING, SESSION_TTL_MS } from './auth.constants.js';

// The secret carries 256 random bits: a fast hash leaves nothing to guess.
const REFRESH_HASH_ALGORITHM = 'sha256';

export interface SessionSecret {
  sessionId: string;
  secret: string;
  expiresAt: Date;
}

@Injectable()
export class SessionsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string): Promise<SessionSecret> {
    const secret = generateSecret();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    const { id } = await this.prisma.session.create({
      data: { user_id: userId, refresh_hash: hashSecret(secret), expires_at: expiresAt },
      select: { id: true },
    });
    return { sessionId: id, secret, expiresAt };
  }

  async isLive(sessionId: string): Promise<boolean> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId, ...liveAt(new Date()) },
      select: { id: true },
    });
    return session !== null;
  }
}

function generateSecret(): string {
  return randomBytes(REFRESH_SECRET_BYTES).toString(REFRESH_SECRET_ENCODING);
}

function hashSecret(secret: string) {
  return createHash(REFRESH_HASH_ALGORITHM).update(secret).digest();
}

function liveAt(now: Date) {
  return { revoked_at: null, expires_at: { gt: now } } satisfies Prisma.SessionWhereInput;
}
