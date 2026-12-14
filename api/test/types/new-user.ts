import type { SignedIn } from './signed-in.js';

export interface NewUser extends SignedIn {
  id: string;
}
