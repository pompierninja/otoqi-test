import type { AccessTokenClaims } from './access-token-claims.js';

export type UnverifiedClaims = Partial<Record<keyof AccessTokenClaims, unknown>>;
