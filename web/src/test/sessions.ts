import { Permission } from '../features/auth/types/permission';
import { Role } from '../features/auth/types/role';
import type { Session } from '../features/auth/types/session';

// Each role with the permissions the API's matrix grants it.
export const VIEWER_SESSION: Session = {
  token: 'viewer-token',
  role: Role.Viewer,
  permissions: [Permission.TransportsRead],
};

export const ADMIN_SESSION: Session = {
  token: 'admin-token',
  role: Role.Admin,
  permissions: [Permission.TransportsRead, Permission.TransportsUpdateStatus],
};
