import type { Permission } from './permission';
import type { Role } from './role';

export interface Session {
  token: string;
  role: Role;
  permissions: readonly Permission[];
}
