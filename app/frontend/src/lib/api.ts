import type { TokenResponse } from '@ecommerce/schemas';
import type { AxiosError, InternalAxiosRequestConfig } from 'axios';
import axios from 'axios';

import { useSessionStore } from '@/stores/session';

// In development the app talks to the backend directly (cross-origin, so the
// backend's CORS allowlist must include the dev server origin). Production
// defaults to the same-origin `/api` path, which a reverse proxy forwards.
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? 'http://localhost:3000' : '/api')
).replace(/\/$/, '');

export class ApiError extends Error {
  readonly status: number;
  readonly code: string | undefined;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export const api = axios.create({ baseURL: API_BASE_URL });

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const accessToken = useSessionStore.getState().session?.accessToken;
  if (config.skipAuth !== true && accessToken !== undefined) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
  }
  return config;
});

let refreshInFlight: Promise<boolean> | null = null;

/** Single-flight refresh so concurrent 401s only rotate the token pair once. */
function refreshAccessToken(): Promise<boolean> {
  refreshInFlight ??= (async () => {
    const current = useSessionStore.getState().session;
    if (current === null) {
      return false;
    }

    try {
      // Use plain axios here so the refresh call cannot re-enter our interceptors.
      const { data } = await axios.post<TokenResponse>(`${API_BASE_URL}/auth/refresh`, {
        refreshToken: current.refreshToken,
      });
      useSessionStore.getState().updateTokens(data);
      return true;
    } catch {
      // An expired refresh token must not trap the user in a signed-in shell.
      useSessionStore.getState().setSession(null);
      return false;
    }
  })().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

function toApiError(error: AxiosError): ApiError {
  const payload = error.response?.data as { error?: unknown; code?: unknown } | undefined;
  const message =
    typeof payload?.error === 'string'
      ? payload.error
      : error.response !== undefined
        ? `Request failed with status ${error.response.status}`
        : 'Could not reach the API. Is the backend running?';

  return new ApiError(
    message,
    error.response?.status ?? 0,
    typeof payload?.code === 'string' ? payload.code : undefined,
  );
}

api.interceptors.response.use(undefined, async (error: AxiosError) => {
  const config = error.config as InternalAxiosRequestConfig | undefined;

  if (
    config === undefined ||
    config.skipAuth === true ||
    config._retry === true ||
    error.response?.status !== 401
  ) {
    return Promise.reject(toApiError(error));
  }

  config._retry = true;
  if (!(await refreshAccessToken())) {
    return Promise.reject(toApiError(error));
  }

  return api.request(config);
});
