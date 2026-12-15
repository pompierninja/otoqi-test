import { Navigate, useLocation } from 'react-router';
import { useLoggedOut, useSession } from '../features/auth/session/sessionStore';
import { AppPath, NEXT_PARAM } from './app.constants';
import { AppShell } from './AppShell';

export function RequireSession() {
  const session = useSession();
  const loggedOut = useLoggedOut();
  const { pathname, search } = useLocation();

  if (session === null) {
    const loginSearch = loggedOut
      ? ''
      : String(new URLSearchParams({ [NEXT_PARAM]: `${pathname}${search}` }));
    return <Navigate to={{ pathname: AppPath.Login, search: loginSearch }} replace />;
  }
  return <AppShell role={session.role} />;
}
