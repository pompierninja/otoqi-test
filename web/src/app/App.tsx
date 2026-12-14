import { useEffect, useState } from 'react';
import { LoginPage } from '../features/auth/components/LoginPage';
import { refreshSession } from '../features/auth/session/refreshSession';
import { useSession } from '../features/auth/session/sessionStore';
import { AppShell } from './AppShell';

export function App() {
  const session = useSession();
  const [restoring, setRestoring] = useState(true);

  // Not a query: a retry or refetch could replay a rotated refresh secret, which ends the session.
  useEffect(() => {
    let active = true;
    const finishRestoring = () => {
      if (active) {
        setRestoring(false);
      }
    };
    // A refused refresh has already emptied the store: the login page is the answer.
    refreshSession().then(finishRestoring, finishRestoring);
    return () => {
      active = false;
    };
  }, []);

  if (restoring) {
    return <main aria-busy="true" />;
  }
  return session ? <AppShell role={session.role} /> : <LoginPage />;
}
