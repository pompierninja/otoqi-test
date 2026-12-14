import type { User } from '../../../generated/prisma/client.js';

export type Account = Pick<User, 'id' | 'role'>;
