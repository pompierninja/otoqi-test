import type { Role } from '../../../generated/prisma/enums.js';
import type { Permission } from '../../authorization/permission.enum.js';

export interface TokenResponse {
  token: string;
  role: Role;
  expires_in: number;
  permissions: readonly Permission[];
}
