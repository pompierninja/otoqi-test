import type { Session } from './session';
import type { SignOutReason } from './signOutReason';

export interface SessionState {
  session: Session | null;
  signOutReason: SignOutReason;
}
