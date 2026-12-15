import { authApi } from '../api/authApi';
import { REFRESH_LOCK_NAME } from '../auth.constants';
import type { Session } from '../types/session';
import { endSession, setSession } from './sessionStore';

let inFlight: Promise<Session> | null = null;

/** One refresh at a time across tabs, shared in this one: a secret sent twice ends the session. */
export function refreshSession(): Promise<Session> {
  inFlight ??= navigator.locks.request(REFRESH_LOCK_NAME, refreshAndStore).finally(() => {
    inFlight = null;
  });
  return inFlight;
}

async function refreshAndStore(): Promise<Session> {
  try {
    const session = await authApi.refresh();
    setSession(session);
    return session;
  } catch (error) {
    endSession();
    throw error;
  }
}
