import { useSyncExternalStore } from 'react';
import type { Session } from '../types/session';
import { SignOutReason } from '../types/signOutReason';

// In memory only: a reload loses it, and the refresh cookie restores it.
let session: Session | null = null;
let signOutReason = SignOutReason.None;
const listeners = new Set<() => void>();

export function getSession(): Session | null {
  return session;
}

export function setSession(next: Session): void {
  session = next;
  signOutReason = SignOutReason.None;
  notify();
}

/** Signs out on the user's own choice: nothing to tell them, no page to return to. */
export function clearSession(): void {
  session = null;
  signOutReason = SignOutReason.LoggedOut;
  notify();
}

/** Signs out on a refused renewal: the login page says so if this page held a session. */
export function endSession(): void {
  signOutReason = session === null ? SignOutReason.None : SignOutReason.SessionEnded;
  session = null;
  notify();
}

export function useSession(): Session | null {
  return useSyncExternalStore(subscribe, getSession);
}

export function useSessionEnded(): boolean {
  return useSyncExternalStore(subscribe, () => signOutReason === SignOutReason.SessionEnded);
}

export function useLoggedOut(): boolean {
  return useSyncExternalStore(subscribe, () => signOutReason === SignOutReason.LoggedOut);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(): void {
  listeners.forEach((listener) => listener());
}
