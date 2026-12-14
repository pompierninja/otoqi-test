import { Role } from '../generated/prisma/enums.js';

// The brief's test accounts: it publishes their passwords.
export const DEMO_USERS = [
  { email: 'admin@otoqi.com', password: 'Admin2024!', role: Role.admin },
  { email: 'viewer@otoqi.com', password: 'Viewer2024!', role: Role.viewer },
] as const;
