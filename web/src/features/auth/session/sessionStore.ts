import { useSyncExternalStore } from 'react';
import type { Session } from '../types/session';

// In memory only: a reload loses it, and the refresh cookie restores it.
let session: Session | null = null;
const listeners = new Set<() => void>();

export function getSession(): Session | null {
  return session;
}

export function setSession(next: Session): void {
  session = next;
  notify();
}

export function clearSession(): void {
  session = null;
  notify();
}

export function useSession(): Session | null {
  return useSyncExternalStore(subscribe, getSession);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(): void {
  listeners.forEach((listener) => listener());
}
