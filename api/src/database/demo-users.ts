import { Role } from '../generated/prisma/enums.js';

// The brief's test accounts: it publishes their passwords.
export const DEMO_ADMIN = {
  email: 'admin@otoqi.com',
  password: 'Admin2024!',
  role: Role.admin,
} as const;
export const DEMO_VIEWER = {
  email: 'viewer@otoqi.com',
  password: 'Viewer2024!',
  role: Role.viewer,
} as const;
export const DEMO_USERS = [DEMO_ADMIN, DEMO_VIEWER] as const;
