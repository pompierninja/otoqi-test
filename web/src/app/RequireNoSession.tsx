import { Navigate, Outlet, useSearchParams } from 'react-router';
import { useSession } from '../features/auth/session/sessionStore';
import { NEXT_PARAM } from './app.constants';
import { safeNextPath } from './helpers/safeNextPath';

export function RequireNoSession() {
  const session = useSession();
  const [searchParams] = useSearchParams();

  if (session !== null) {
    const next = safeNextPath(searchParams.get(NEXT_PARAM), window.location.origin);
    return <Navigate to={next} replace />;
  }
  return <Outlet />;
}
