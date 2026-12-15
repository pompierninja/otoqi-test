import { Role } from '../../generated/prisma/enums.js';
import { Permission } from './permission.enum.js';

const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  [Role.admin]: [Permission.TransportsRead, Permission.TransportsUpdateStatus],
  [Role.viewer]: [Permission.TransportsRead],
};

export function permissionsOf(role: Role): readonly Permission[] {
  return ROLE_PERMISSIONS[role];
}

/** The roles that hold a permission, which a 403's message names. */
export function rolesGranting(permission: Permission): Role[] {
  return Object.values(Role).filter((role) => ROLE_PERMISSIONS[role].includes(permission));
}
