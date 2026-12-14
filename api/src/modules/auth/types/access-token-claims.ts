import type { Role } from '../../../generated/prisma/enums.js';

export interface AccessTokenClaims {
  user_id: string;
  role: Role;
  sid: string;
}
