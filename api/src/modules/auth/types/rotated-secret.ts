import type { SessionSecret } from './session-secret.js';

export interface RotatedSecret extends SessionSecret {
  userId: string;
}
