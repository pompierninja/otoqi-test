import { authApi } from '../api/authApi';
import { REFRESH_LOCK_NAME } from '../auth.constants';
import type { Session } from '../types/session';
import { clearSession, setSession } from './sessionStore';

let inFlight: Promise<Session> | null = null;

// The API reads a secret presented twice as a stolen copy and ends the session, so callers in this
// tab share one refresh, and the lock queues the other tabs until its cookie is rotated.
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
    clearSession();
    throw error;
  }
}
