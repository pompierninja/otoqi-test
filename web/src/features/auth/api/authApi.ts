import { http } from '../../../shared/api/http';
import { AuthPath } from '../auth.constants';
import type { Session } from '../types/session';

export const authApi = {
  async login(email: string, password: string): Promise<Session> {
    const credentials = JSON.stringify({ email, password });
    const { body } = await http<Session>(AuthPath.Login, { method: 'POST', body: credentials });
    return toSession(body);
  },

  async refresh(): Promise<Session> {
    const { body } = await http<Session>(AuthPath.Refresh, { method: 'POST' });
    return toSession(body);
  },

  async logout(): Promise<void> {
    await http<void>(AuthPath.Logout, { method: 'POST' });
  },
};

// The response also carries expires_in, which the session ignores: a 401 is what calls for a refresh.
function toSession({ token, role, permissions }: Session): Session {
  return { token, role, permissions };
}
