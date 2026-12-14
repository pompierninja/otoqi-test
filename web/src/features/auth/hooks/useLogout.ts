import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi } from '../api/authApi';
import { clearSession } from '../session/sessionStore';

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => authApi.logout(),
    // Only once the API has ended the session: a shared machine never keeps a live refresh cookie
    // behind the login page.
    onSuccess: () => {
      clearSession();
      queryClient.clear();
    },
  });
}
