import { http } from '../../../shared/api/http';
import { AuthPath } from '../auth.constants';
import type { Session } from '../types/session';

export const authApi = {
  async login(email: string, password: string): Promise<Session> {
    const body = JSON.stringify({ email, password });
    return toSession(await http<Session>(AuthPath.Login, { method: 'POST', body }));
  },

  async refresh(): Promise<Session> {
    return toSession(await http<Session>(AuthPath.Refresh, { method: 'POST' }));
  },

  logout(): Promise<void> {
    return http<void>(AuthPath.Logout, { method: 'POST' });
  },
};

// The response also carries expires_in, which the session ignores: a 401 is what calls for a refresh.
function toSession({ token, role, permissions }: Session): Session {
  return { token, role, permissions };
}
