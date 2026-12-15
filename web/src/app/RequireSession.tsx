import { Navigate, useLocation } from 'react-router';
import { useSession, useSignOutReason } from '../features/auth/session/sessionStore';
import { SignOutReason } from '../features/auth/types/signOutReason';
import { AppPath, NEXT_PARAM } from './app.constants';
import { AppShell } from './AppShell';

export function RequireSession() {
  const session = useSession();
  const signOutReason = useSignOutReason();
  const { pathname, search } = useLocation();

  if (session === null) {
    const loginSearch =
      signOutReason === SignOutReason.LoggedOut
        ? ''
        : String(new URLSearchParams({ [NEXT_PARAM]: `${pathname}${search}` }));
    return <Navigate to={{ pathname: AppPath.Login, search: loginSearch }} replace />;
  }
  return <AppShell role={session.role} />;
}
