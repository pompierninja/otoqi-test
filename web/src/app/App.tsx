import { useEffect, useState } from 'react';
import { Outlet } from 'react-router';
import { refreshSession } from '../features/auth/session/refreshSession';
import { isUnauthorized } from '../shared/api/isUnauthorized';
import { BootLoader } from './BootLoader';
import { ServiceUnavailable } from './ServiceUnavailable';
import { BootState } from './types/bootState';

export function App() {
  const [boot, setBoot] = useState(BootState.Restoring);
  const restoring = boot === BootState.Restoring || boot === BootState.Retrying;

  // Not a query: a retry or refetch could replay a rotated refresh secret, which ends the session.
  // A Retry starts once the failed request has settled, never beside one still in flight.
  useEffect(() => {
    if (!restoring) {
      return;
    }
    refreshSession()
      .then(() => setBoot(BootState.Ready))
      // A refusal is a visitor without a session: the login page is the answer. Anything else is
      // the API or the network failing, which the login page could not get past either.
      .catch((error: unknown) =>
        setBoot(isUnauthorized(error) ? BootState.Ready : BootState.Unavailable),
      );
  }, [restoring]);

  if (boot === BootState.Restoring) {
    return <BootLoader />;
  }
  if (boot === BootState.Ready) {
    return <Outlet />;
  }
  return (
    <ServiceUnavailable
      retrying={boot === BootState.Retrying}
      onRetry={() => setBoot(BootState.Retrying)}
    />
  );
}
