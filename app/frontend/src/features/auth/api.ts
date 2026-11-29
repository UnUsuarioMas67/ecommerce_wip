import type { AuthResponse, CreateUserInput, LoginInput, PublicUser } from '@ecommerce/schemas';

import { api } from '@/lib/api';

export function login(input: LoginInput): Promise<AuthResponse> {
  return api
    .post<AuthResponse>('/auth/login', input, { skipAuth: true })
    .then(({ data }) => data);
}

export function register(input: CreateUserInput): Promise<AuthResponse> {
  return api
    .post<AuthResponse>('/auth/register', input, { skipAuth: true })
    .then(({ data }) => data);
}

export async function fetchCurrentUser(signal?: AbortSignal): Promise<PublicUser> {
  const { data } = await api.get<{ user: PublicUser }>('/auth/me', { signal });
  return data.user;
}

export async function logout(refreshToken: string): Promise<void> {
  await api.post('/auth/logout', { refreshToken }, { skipAuth: true });
}
