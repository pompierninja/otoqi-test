import type { RefreshToken } from './refresh-token.js';

export interface SessionSecret extends RefreshToken {
  expiresAt: Date;
  userId: string;
}
