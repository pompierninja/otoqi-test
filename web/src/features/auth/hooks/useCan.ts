import { useSession } from '../session/sessionStore';
import type { Permission } from '../types/permission';

export function useCan(permission: Permission): boolean {
  return useSession()?.permissions.includes(permission) ?? false;
}
