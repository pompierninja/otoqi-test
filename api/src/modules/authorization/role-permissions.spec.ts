import { describe, expect, it } from 'vitest';
import { Role } from '../../generated/prisma/enums.js';
import { Permission } from './permission.enum.js';
import { permissionsOf, rolesGranting } from './role-permissions.js';

describe('role permissions', () => {
  it('grants viewers read only', () => {
    expect(permissionsOf(Role.viewer)).toEqual([Permission.TransportsRead]);
  });

  it('grants admins read and status updates', () => {
    expect(permissionsOf(Role.admin)).toEqual([
      Permission.TransportsRead,
      Permission.TransportsUpdateStatus,
    ]);
  });

  it('names admin alone for status updates', () => {
    expect(rolesGranting(Permission.TransportsUpdateStatus)).toEqual([Role.admin]);
  });
});
