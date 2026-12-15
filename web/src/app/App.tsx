import { useEffect, useState } from 'react';
import { Outlet } from 'react-router';
import { refreshSession } from '../features/auth/session/refreshSession';

export function App() {
  const [restoring, setRestoring] = useState(true);

  // Not a query: a retry or refetch could replay a rotated refresh secret, which ends the session.
  useEffect(() => {
    const finishRestoring = () => setRestoring(false);
    // A refused refresh has already emptied the store: the login page is the answer.
    refreshSession().then(finishRestoring, finishRestoring);
  }, []);

  if (restoring) {
    return <main aria-busy="true" />;
  }
  return <Outlet />;
}
