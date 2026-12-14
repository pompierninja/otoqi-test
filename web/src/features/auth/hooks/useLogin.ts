import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi } from '../api/authApi';
import { setSession } from '../session/sessionStore';
import type { Credentials } from '../types/credentials';

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ email, password }: Credentials) => authApi.login(email, password),
    // Cleared at login, the cache never holds a previous user's data, however that session ended.
    onSuccess: (session) => {
      queryClient.clear();
      setSession(session);
    },
  });
}
