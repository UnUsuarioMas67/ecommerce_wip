import type { CreateUserInput, LoginInput, UpdateUserInput } from '@ecommerce/schemas';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSessionStore } from '@/stores/session';
import { fetchCurrentUser, login, logout, register, updateProfile } from './api';

const authKeys = {
  me: ['auth', 'me'] as const,
};

/** The signed-in session (tokens + user), shared by every component. */
export function useSession() {
  return useSessionStore((state) => state.session);
}

/**
 * Re-reads the user from `GET /auth/me` so the UI reflects server-side changes
 * and proves the access token works. The login response seeds the cache, so the
 * name renders immediately while the request is in flight.
 */
export function useMe() {
  const session = useSession();

  return useQuery({
    queryKey: authKeys.me,
    queryFn: ({ signal }) => fetchCurrentUser(signal),
    enabled: session !== null,
    placeholderData: session?.user,
    staleTime: 60_000,
    retry: false,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  const setSession = useSessionStore((state) => state.setSession);

  return useMutation({
    mutationFn: (input: LoginInput) => login(input),
    onSuccess: (data) => {
      setSession({
        user: data.user,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      });
      queryClient.setQueryData(authKeys.me, data.user);
    },
  });
}

/** Registers a client account (the API ignores any role supplied by callers). */
export function useRegister() {
  const queryClient = useQueryClient();
  const setSession = useSessionStore((state) => state.setSession);

  return useMutation({
    mutationFn: (input: CreateUserInput) => register(input),
    onSuccess: (data) => {
      setSession({
        user: data.user,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      });
      queryClient.setQueryData(authKeys.me, data.user);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const setSession = useSessionStore((state) => state.setSession);

  return useMutation({
    mutationFn: async () => {
      const session = useSessionStore.getState().session;
      if (session === null) {
        return;
      }
      try {
        await logout(session.refreshToken);
      } catch {
        // The local session is cleared either way: an expired refresh token
        // must not trap the user in a signed-in shell.
      }
    },
    onSettled: () => {
      setSession(null);
      queryClient.clear();
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const setSession = useSessionStore((state) => state.setSession);

  return useMutation({
    mutationFn: (input: UpdateUserInput) => updateProfile(input),
    onSuccess: (data) => {
      const current = useSessionStore.getState().session;
      if (current === null) {
        return;
      }
      setSession({
        user: data.user,
        accessToken: data.accessToken ?? current.accessToken,
        refreshToken: data.refreshToken ?? current.refreshToken,
      });
      queryClient.setQueryData(authKeys.me, data.user);
    },
  });
}
