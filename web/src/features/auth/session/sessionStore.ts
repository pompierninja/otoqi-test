import { useSyncExternalStore } from 'react';
import type { Session } from '../types/session';

// In memory only: a reload loses it, and the refresh cookie restores it.
let session: Session | null = null;
// True once the API refused to renew a session this page held: the login page then says so.
let sessionEnded = false;
const listeners = new Set<() => void>();

export function getSession(): Session | null {
  return session;
}

export function setSession(next: Session): void {
  session = next;
  sessionEnded = false;
  notify();
}

// The user's own choice, or a first visit: nothing to tell them.
export function clearSession(): void {
  session = null;
  sessionEnded = false;
  notify();
}

// The API refused a renewal. A page that held no session (a first visit) has nothing to report.
export function endSession(): void {
  sessionEnded = session !== null;
  session = null;
  notify();
}

export function useSession(): Session | null {
  return useSyncExternalStore(subscribe, getSession);
}

export function useSessionEnded(): boolean {
  return useSyncExternalStore(subscribe, () => sessionEnded);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(): void {
  listeners.forEach((listener) => listener());
}
