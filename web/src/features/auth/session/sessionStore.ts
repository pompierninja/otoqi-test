import { create } from 'zustand';
import type { Session } from '../types/session';
import type { SessionState } from '../types/sessionState';
import { SignOutReason } from '../types/signOutReason';

// In memory only: a reload loses it, and the refresh cookie restores it.
const useSessionStore = create<SessionState>()(() => ({
  session: null,
  signOutReason: SignOutReason.None,
}));

export function getSession(): Session | null {
  return useSessionStore.getState().session;
}

export function setSession(session: Session): void {
  useSessionStore.setState({ session, signOutReason: SignOutReason.None });
}

/** Signs out on the user's own choice: nothing to tell them, no page to return to. */
export function clearSession(): void {
  useSessionStore.setState({ session: null, signOutReason: SignOutReason.LoggedOut });
}

/** Signs out on a refused renewal: the login page says so if this page held a session. */
export function endSession(): void {
  useSessionStore.setState(({ session }) => ({
    session: null,
    signOutReason: session === null ? SignOutReason.None : SignOutReason.SessionEnded,
  }));
}

export function useSession(): Session | null {
  return useSessionStore((state) => state.session);
}

export function useSignOutReason(): SignOutReason {
  return useSessionStore((state) => state.signOutReason);
}
