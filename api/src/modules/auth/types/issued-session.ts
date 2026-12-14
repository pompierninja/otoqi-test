import type { TokenResponse } from '../dto/token.response.js';

export interface IssuedSession {
  response: TokenResponse;
  cookieValue: string;
  expiresAt: Date;
}
